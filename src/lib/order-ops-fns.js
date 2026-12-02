import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assignOrderTo, loadAssignees, rotateAssignees } from "@/lib/order-assignment.server";
import { currentTracks, legacyStatusFor } from "@/lib/order-tracks";
import { applyOrderTrack } from "@/lib/order-status.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const STALE_HOURS = 24;

const leanOrder = (order) => ({
  id: order.id,
  order_number: order.order_number,
  customer_name: order.customer_name,
  phone: order.phone,
  status: order.status,
  confirmation_status: currentTracks(order).confirmation_status,
  delivery_status: currentTracks(order).delivery_status,
  total: round(order.total),
  items_count: order.items_count || 0,
  assigned_to_id: order.assigned_to_id || "",
  assigned_to_name: order.assigned_to_name || "",
  assigned_at: order.assigned_at || "",
  notes: order.notes || "",
  tags: asArray(order.tags),
  merged_into_id: order.merged_into_id || "",
  created_date: order.created_date,
});

const hoursSince = (value) => {
  const time = new Date(value || 0).getTime();
  if (!Number.isFinite(time) || !time) return 0;
  return Math.round((Date.now() - time) / 36e5);
};

const staleAt = (order) => {
  const stamp = order.last_status_change_at || order.created_date;
  return hoursSince(stamp) >= STALE_HOURS;
};

async function storeContext(context, permissionKey = "orders.read") {
  const base44 = context.getBase44();
  const db = base44.asServiceRole.entities;
  const access = await resolveStoreAccess(base44, context.user);
  if (access.store) requirePermission(access, permissionKey);
  return { base44, db, access, store: access.store };
}

// ── طابور التدخل: مرفوض + بلا جواب + راكد بلا تغيير حالة 24 ساعة ──────────────
export const getInterventionQueue = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, access, store } = await storeContext(context, "orders.read");
    if (!store) return { rejected: [], no_answer: [], stalled: [], counts: {}, assignees: [] };
    const canWrite = access.permissions.includes("*") || access.permissions.includes("orders.write");

    const [trackRows, legacyRows, pendingRows, assignees] = await Promise.all([
      db.Order.filter(
        { store_id: store.id, confirmation_status: { $in: ["rejected", "no_answer"] } },
        { sort: "-created_date", limit: 80 },
      ).catch(() => []),
      db.Order.filter(
        { store_id: store.id, status: { $in: ["cancelled", "refused", "pending"] } },
        { sort: "-created_date", limit: 80 },
      ).catch(() => []),
      db.Order.filter(
        { store_id: store.id, confirmation_status: "pending_confirmation" },
        { sort: "created_date", limit: 150 },
      ).catch(() => []),
      canWrite ? loadAssignees(db, store.id) : [],
    ]);

    const merged = new Map();
    [...asArray(trackRows), ...asArray(legacyRows), ...asArray(pendingRows)].forEach((order) => {
      if (!order?.id || order.merged_into_id) return;
      merged.set(order.id, order);
    });
    const rows = [...merged.values()];

    const rejected = [];
    const no_answer = [];
    const stalled = [];
    rows.forEach((order) => {
      const tracks = currentTracks(order);
      const wasConfirmed = !!order.confirmed_at;
      if (tracks.confirmation_status === "rejected" && !wasConfirmed) rejected.push(order);
      else if (tracks.confirmation_status === "no_answer") no_answer.push(order);
      else if (tracks.confirmation_status === "pending_confirmation" && staleAt(order)) stalled.push(order);
    });

    const ids = rows.map((order) => order.id);
    const attempts = ids.length
      ? asArray(await db.CallAttempt.filter({ store_id: store.id, order_id: { $in: ids } }, { limit: 500 }).catch(() => []))
      : [];
    const attemptsByOrder = {};
    attempts.forEach((row) => {
      attemptsByOrder[row.order_id] = (attemptsByOrder[row.order_id] || 0) + 1;
    });

    const decorate = (list) =>
      list
        .sort((a, b) => new Date(a.created_date || 0) - new Date(b.created_date || 0))
        .slice(0, 40)
        .map((order) => ({
          ...leanOrder(order),
          call_attempts: attemptsByOrder[order.id] || 0,
          age_hours: hoursSince(order.last_status_change_at || order.created_date),
        }));

    return {
      rejected: decorate(rejected),
      no_answer: decorate(no_answer),
      stalled: decorate(stalled),
      counts: { rejected: rejected.length, no_answer: no_answer.length, stalled: stalled.length },
      assignees,
      can_write: canWrite,
    };
  });

// إعادة محاولة: يعيد مسار التأكيد إلى «بانتظار التأكيد» (ويعيد التوصيل إن أُلغي)،
// ثم يعيد الإسناد اختيارياً — دون أي أثر على المخزون.
export const retryOrderConfirmation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      member_id: z.string().max(64).optional().nullable(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context, "orders.write");
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب غير موجود");
    if (order.merged_into_id) throw new Error("هذا الطلب مدمج في طلب آخر");

    const tracks = currentTracks(order);
    const next = {
      confirmation_status: "pending_confirmation",
      delivery_status: tracks.delivery_status === "cancelled" ? "not_shipped" : tracks.delivery_status,
    };
    const status = legacyStatusFor(next.confirmation_status, next.delivery_status);
    const now = new Date().toISOString();

    await db.Order.update(order.id, {
      ...next,
      status,
      last_status_change_at: now,
      cancelled_reason: "",
    });

    await db.OrderStatusHistory.create({
      store_id: store.id,
      order_id: order.id,
      track: "confirmation",
      from_status: order.status,
      to_status: status,
      from_value: tracks.confirmation_status,
      to_value: "pending_confirmation",
      note: data.note || "إعادة محاولة التأكيد",
      changed_by: context.user.full_name || context.user.email || "",
    });

    if (data.member_id) {
      const assignees = await loadAssignees(db, store.id);
      const assignee = assignees.find((member) => member.id === data.member_id);
      if (assignee) await assignOrderTo(db, { storeId: store.id, order, assignee });
    }

    return { id: order.id, status, confirmation_status: "pending_confirmation" };
  });

// إعادة إسناد الطلبات الراكدة (بلا تغيير حالة 24 ساعة) بالتناوب.
export const reassignStalledOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ member_id: z.string().max(64).optional().nullable() }).optional())
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context, "orders.write");
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const pending = asArray(
      await db.Order.filter(
        { store_id: store.id, confirmation_status: "pending_confirmation" },
        { sort: "created_date", limit: 120 },
      ).catch(() => []),
    );
    const stalled = pending.filter((order) => !order.merged_into_id && staleAt(order)).slice(0, 40);
    if (!stalled.length) return { reassigned: 0 };

    if (data?.member_id) {
      const assignees = await loadAssignees(db, store.id);
      const assignee = assignees.find((member) => member.id === data.member_id);
      if (!assignee) throw new Error("العضو غير متاح للإسناد");
      for (const order of stalled) {
        await assignOrderTo(db, { storeId: store.id, order, assignee });
      }
    } else {
      await rotateAssignees(db, store.id, stalled);
    }

    await db.OrderStatusHistory.bulkCreate(
      stalled.map((order) => ({
        store_id: store.id,
        order_id: order.id,
        track: "status",
        from_status: order.status,
        to_status: order.status,
        from_value: order.assigned_to_name || "بدون إسناد",
        to_value: "إعادة إسناد آلية",
        note: `إعادة إسناد آلية — راكد ${STALE_HOURS} ساعة`,
        changed_by: context.user.full_name || context.user.email || "",
      })),
    ).catch(() => {});

    return { reassigned: stalled.length };
  });

// ── الوسوم والدمج ─────────────────────────────────────────────────────────────
export const setOrderTrack = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      track: z.enum(["confirmation", "delivery"]),
      value: z.string().min(1).max(30),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) =>
    applyOrderTrack({
      base44: context.getBase44(),
      user: context.user,
      order_id: data.order_id,
      track: data.track,
      value: data.value,
      note: data.note || "",
    }),
  );

export const setOrderTags = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      tags: z.array(z.string().trim().min(1).max(24)).max(10),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context, "orders.write");
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب غير موجود");
    const tags = [...new Set(data.tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 10);
    await db.Order.update(order.id, { tags });
    return { id: order.id, tags };
  });

export const mergeOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      primary_id: z.string().min(1).max(64),
      duplicate_ids: z.array(z.string().min(1).max(64)).min(1).max(5),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context, "orders.write");
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const primary = await db.Order.get(data.primary_id).catch(() => null);
    if (!primary || primary.store_id !== store.id) throw new Error("الطلب الأساسي غير موجود");
    if (primary.merged_into_id) throw new Error("الطلب الأساسي مدمج في طلب آخر");

    const duplicates = asArray(
      await db.Order.filter(
        { store_id: store.id, id: { $in: data.duplicate_ids.filter((id) => id !== primary.id) } },
        { limit: 5 },
      ),
    ).filter((order) => !order.merged_into_id);
    if (!duplicates.length) throw new Error("لا توجد طلبات صالحة للدمج");

    const primaryItems = asArray(await db.OrderItem.filter({ store_id: store.id, order_id: primary.id }, { limit: 100 }));
    let subtotal = round(primary.subtotal);
    let discount = round(primary.discount_total);
    let bump = round(primary.bump_total);
    let itemsCount = round(primary.items_count) || primaryItems.length;
    let added = 0;
    const mergedNames = [];

    for (const duplicate of duplicates) {
      const dupItems = asArray(
        await db.OrderItem.filter({ store_id: store.id, order_id: duplicate.id }, { limit: 100 }),
      );
      for (const item of dupItems) {
        const match = primaryItems.find(
          (row) =>
            (row.product_id && row.product_id === item.product_id && (row.variant_id || "") === (item.variant_id || "")) ||
            (!row.product_id && row.product_name === item.product_name && (row.variant_label || "") === (item.variant_label || "")),
        );
        if (match) {
          const quantity = round(match.quantity) + round(item.quantity);
          await db.OrderItem.update(match.id, {
            quantity,
            line_total: round(match.unit_price) * quantity,
          });
          match.quantity = quantity;
          match.line_total = round(match.unit_price) * quantity;
          await db.OrderItem.delete(item.id);
        } else {
          await db.OrderItem.update(item.id, { order_id: primary.id });
          primaryItems.push(item);
        }
      }
      subtotal += round(duplicate.subtotal);
      discount += round(duplicate.discount_total);
      bump += round(duplicate.bump_total);
      itemsCount += round(duplicate.items_count) || dupItems.length;
      added +=
        round(duplicate.subtotal) -
        round(duplicate.discount_total) +
        round(duplicate.bump_total) +
        round(duplicate.upsell_total);
      mergedNames.push(duplicate.order_number);

      await db.Order.update(duplicate.id, {
        status: "cancelled",
        confirmation_status: "rejected",
        delivery_status: "cancelled",
        merged_into_id: primary.id,
        merged_at: new Date().toISOString(),
        last_status_change_at: new Date().toISOString(),
        tags: [...new Set([...asArray(duplicate.tags), "مدمج"])],
        cancelled_reason: `مدمج في الطلب ${primary.order_number}`,
        notes: `${duplicate.notes || ""}${duplicate.notes ? " — " : ""}مدمج في الطلب ${primary.order_number}`.trim(),
      });

      await db.OrderStatusHistory.create({
        store_id: store.id,
        order_id: duplicate.id,
        track: "status",
        from_status: duplicate.status,
        to_status: "cancelled",
        from_value: duplicate.order_number,
        to_value: primary.order_number,
        note: `تم دمج الطلب في ${primary.order_number}`,
        changed_by: context.user.full_name || context.user.email || "",
      });
    }

    const updated = await db.Order.update(primary.id, {
      subtotal,
      discount_total: discount,
      bump_total: bump,
      items_count: itemsCount,
      total: Math.max(0, round(primary.total) + added),
      tags: [...new Set([...asArray(primary.tags), "دمج"])],
      last_status_change_at: new Date().toISOString(),
    });

    await db.OrderStatusHistory.create({
      store_id: store.id,
      order_id: primary.id,
      track: "status",
      from_status: primary.status,
      to_status: primary.status,
      from_value: "",
      to_value: mergedNames.join(" / "),
      note: `دُمجت الطلبات: ${mergedNames.join(" / ")}`,
      changed_by: context.user.full_name || context.user.email || "",
    });

    return {
      id: primary.id,
      merged: duplicates.length,
      total: round(updated.total),
      items_count: round(updated.items_count),
    };
  });

// ── لوحة أداء المؤكدين ───────────────────────────────────────────────────────
const DAY = 24 * 60 * 60 * 1000;

// محاولات المكالمة تُسجَّل بمعرّف المستخدم (agent_id) بينما الإسناد بمعرّف
// عضو الفريق — نطابق الاثنين.
function summarise(orders, member, attemptsByAgent) {
  const memberId = member?.id || "";
  const own = member ? orders.filter((order) => (order.assigned_to_id || "") === memberId) : orders;
  const confirmed = own.filter((order) => currentTracks(order).confirmation_status === "confirmed");
  const rejected = own.filter((order) => currentTracks(order).confirmation_status === "rejected");
  const noAnswer = own.filter((order) => currentTracks(order).confirmation_status === "no_answer");
  const decided = confirmed.length + rejected.length + noAnswer.length;
  const delivered = own.filter((order) => currentTracks(order).delivery_status === "delivered");
  const durations = confirmed
    .map((order) => {
      const start = new Date(order.created_date || 0).getTime();
      const end = new Date(order.confirmed_at || 0).getTime();
      if (!Number.isFinite(start) || !Number.isFinite(end) || !start || !end) return null;
      return Math.max(0, (end - start) / 60000);
    })
    .filter((value) => value != null);

  return {
    assigned: own.length,
    confirmed: confirmed.length,
    rejected: rejected.length,
    no_answer: noAnswer.length,
    decided,
    confirmation_rate: decided ? Math.round((confirmed.length / decided) * 100) : null,
    avg_minutes: durations.length ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null,
    delivered: delivered.length,
    revenue: delivered.reduce((sum, order) => sum + round(order.total), 0),
    profit: delivered.reduce((sum, order) => sum + (round(order.total) - round(order.cost_total)), 0),
    attempts: member
      ? attemptsByAgent[member.user_id] || attemptsByAgent[memberId] || 0
      : Object.values(attemptsByAgent).reduce((sum, value) => sum + (Number(value) || 0), 0),
  };
}

export const getConfirmerPerformance = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ days: z.number().int().min(7).max(90).optional() }).optional())
  .handler(async ({ data, context }) => {
    const days = data?.days || 30;
    const { db, access, store } = await storeContext(context, "orders.read");
    if (!store) return { days, rows: [], totals: null, previous: null };

    const now = Date.now();
    const currentStart = new Date(now - days * DAY).toISOString();
    const previousStart = new Date(now - 2 * days * DAY).toISOString();

    const [members, currentRows, previousRows, attemptsAgg, prevAttemptsAgg] = await Promise.all([
      loadAssignees(db, store.id),
      db.Order.filter({ store_id: store.id, created_date: { $gte: currentStart } }, { sort: "-created_date", limit: 800 }),
      db.Order.filter(
        { store_id: store.id, created_date: { $gte: previousStart, $lt: currentStart } },
        { sort: "-created_date", limit: 800 },
      ),
      db.CallAttempt.aggregate({ query: { store_id: store.id, called_at: { $gte: currentStart } }, groupBy: "agent_id" }).catch(() => null),
      db.CallAttempt
        .aggregate({ query: { store_id: store.id, called_at: { $gte: previousStart, $lt: currentStart } }, groupBy: "agent_id" })
        .catch(() => null),
    ]);

    const current = asArray(currentRows);
    const previous = asArray(previousRows);
    const attemptsByAgent = {};
    (attemptsAgg?.rows ?? []).forEach((row) => {
      if (row.agent_id) attemptsByAgent[row.agent_id] = row.count || 0;
    });
    const prevAttemptsByAgent = {};
    (prevAttemptsAgg?.rows ?? []).forEach((row) => {
      if (row.agent_id) prevAttemptsByAgent[row.agent_id] = row.count || 0;
    });

    const rows = members.map((member) => ({
      id: member.id,
      name: member.name,
      email: member.email,
      ...summarise(current, member, attemptsByAgent),
      previous: summarise(previous, member, prevAttemptsByAgent),
    }));

    return {
      days,
      rows: rows.sort((a, b) => b.confirmed - a.confirmed),
      totals: summarise(current, null, attemptsByAgent),
      previous: summarise(previous, null, prevAttemptsByAgent),
      can_read_finance: access.permissions.includes("*") || access.permissions.includes("finance.read"),
    };
  });