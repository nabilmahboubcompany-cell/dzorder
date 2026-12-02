import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { applyOrderStatus } from "@/lib/order-status.server";
import { normalizePhone } from "@/lib/constants";
import { buildOrderRisk } from "@/lib/order-risk";
import { currentTracks } from "@/lib/order-tracks";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  assignOrderTo,
  loadAssignees,
  openOrderTally,
  pickAssignee,
} from "@/lib/order-assignment.server";
import { maskPhone } from "@/lib/plans";
import { maskOrderPhones, storeHidesPhones } from "@/lib/phone-privacy.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const STATUS_VALUES = [
  "new",
  "pending",
  "confirmed",
  "preparing",
  "shipped",
  "in_transit",
  "delivered",
  "cancelled",
  "refused",
  "returned",
];

async function loadStore(base44, user) {
  return resolveStoreAccess(base44, user);
}

const shiftKey = (key, days) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

const leanOrder = (order) => ({
  id: order.id,
  order_number: order.order_number,
  customer_name: order.customer_name,
  phone: order.phone,
  wilaya_code: order.wilaya_code || "",
  wilaya_name: order.wilaya_name || "",
  municipality: order.municipality || "",
  status: order.status,
  total: round(order.total),
  items_count: order.items_count || 0,
  payment_method: order.payment_method || "cod",
  payment_status: order.payment_status || "unpaid",
  delivery_company_name: order.delivery_company_name || "",
  tracking_number: order.tracking_number || "",
  assigned_to_name: order.assigned_to_name || "",
  source: order.source || "manual",
  created_date: order.created_date,
});

export const listSellerOrders = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        status: z.string().max(20).optional().nullable(),
        wilaya: z.string().max(8).optional().nullable(),
        company: z.string().max(64).optional().nullable(),
        payment: z.string().max(30).optional().nullable(),
        product: z.string().max(64).optional().nullable(),
        assigned: z.string().max(64).optional().nullable(),
        from: z.string().max(10).optional().nullable(),
        to: z.string().max(10).optional().nullable(),
        search: z.string().max(60).optional().nullable(),
        cursor: z.string().max(300).optional().nullable(),
        limit: z.number().int().min(1).max(200).optional(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStore(base44, context.user);
    const store = access.store;
    if (!store) return { items: [], counts: {}, has_more: false, next_cursor: null, duplicate_phones: [], companies: [] };
    requirePermission(access, "orders.read");

    const query = { store_id: store.id };
    if (input.status) query.status = input.status;
    if (input.wilaya) query.wilaya_code = input.wilaya;
    if (input.company) query.delivery_company_id = input.company;
    if (input.payment) query.payment_method = input.payment;
    if (input.assigned) query.assigned_to_id = input.assigned;
    if (input.product) {
      // فلترة بالمنتج تحتاج بنود الطلبات: نحوّل المنتج إلى قائمة أرقام طلبات.
      const lineRows = asArray(
        await db.OrderItem.filter({ store_id: store.id, product_id: input.product }, { limit: 500 }),
      );
      const orderIds = [...new Set(lineRows.map((row) => row.order_id).filter(Boolean))];
      query.id = { $in: orderIds.length ? orderIds : ["__none__"] };
    }
    if (input.from || input.to) {
      query.created_date = {};
      if (input.from) query.created_date.$gte = `${input.from}T00:00:00+01:00`;
      if (input.to) query.created_date.$lt = `${shiftKey(input.to, 1)}T00:00:00+01:00`;
    }

    const term = String(input.search || "").trim();
    if (term) {
      const digitsTerm = term.replace(/\D/g, "");
      query.$or = [
        { order_number: { $regex: term.toUpperCase() } },
        { customer_name: { $regex: term } },
        ...(digitsTerm ? [{ phone: { $regex: digitsTerm } }] : []),
      ];
    }

    const [page, statusRows, companyRows] = await Promise.all([
      db.Order.filter(query, {
        sort: "-created_date",
        limit: input.limit || 50,
        ...(input.cursor ? { cursor: input.cursor } : {}),
      }),
      db.Order.aggregate({ query: { store_id: store.id }, groupBy: "status" }),
      hasPermission(access, "delivery.read")
        ? db.DeliveryCompany.filter({ store_id: store.id }, { limit: 50 })
        : Promise.resolve([]),
    ]);

    const items = asArray(page);
    const counts = {};
    (statusRows?.rows ?? []).forEach((row) => {
      counts[row.status] = row.count || 0;
    });

    // Duplicate detection: same phone with more than one order in this store.
    let duplicate_phones = [];
    const phones = [...new Set(items.map((order) => order.phone).filter(Boolean))];
    if (phones.length) {
      const samePhone = asArray(
        await db.Order.filter({ store_id: store.id, phone: { $in: phones } }, { limit: 500 }),
      );
      const tally = {};
      samePhone.forEach((order) => {
        tally[order.phone] = (tally[order.phone] || 0) + 1;
      });
      duplicate_phones = Object.keys(tally).filter((phone) => tally[phone] > 1);
    }

    // تقنيع الهاتف في القراءة نفسها: متجر بلا خطة فعّالة لا تستلم أرقاماً كاملة (ولا تصدير CSV بها).
    const hidePhones = await storeHidesPhones(db, store.id);
    const rows = items.map(leanOrder);

    return {
      items: hidePhones ? rows.map(maskOrderPhones) : rows,
      counts,
      has_more: !!page?.has_more,
      next_cursor: page?.next_cursor ?? null,
      duplicate_phones: hidePhones ? duplicate_phones.map(maskPhone) : duplicate_phones,
      companies: asArray(companyRows).map((company) => ({ id: company.id, name: company.name || "" })),
    };
  });

export const getSellerOrderDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "orders.read");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const phoneQuery = order.phone ? { store_id: store.id, phone: order.phone } : null;
    const [
      itemRows,
      historyRows,
      customerRows,
      companyRows,
      customerTotal,
      customerDelivered,
      customerFailed,
      customerReturned,
      deliveredAgg,
      assignees,
      blockedRows,
      changeRows,
    ] = await Promise.all([
      db.OrderItem.filter({ store_id: store.id, order_id: order.id }, { limit: 100 }),
      db.OrderStatusHistory.filter({ store_id: store.id, order_id: order.id }, { sort: "created_date", limit: 50 }),
      phoneQuery
        ? db.Order.filter(phoneQuery, { sort: "-created_date", limit: 20 })
        : Promise.resolve([]),
      db.DeliveryCompany.filter({ store_id: store.id }, { limit: 50 }),
      phoneQuery ? db.Order.count(phoneQuery) : 0,
      phoneQuery ? db.Order.count({ ...phoneQuery, status: "delivered" }) : 0,
      phoneQuery
        ? db.Order.count({ ...phoneQuery, status: { $in: ["cancelled", "refused", "returned"] } })
        : 0,
      phoneQuery ? db.Order.count({ ...phoneQuery, status: "returned" }) : 0,
      phoneQuery
        ? db.Order.aggregate({ query: { ...phoneQuery, status: "delivered" }, sum: ["total"] }).catch(() => null)
        : null,
      hasPermission(access, "orders.write") ? loadAssignees(db, store.id) : [],
      phoneQuery
        ? db.BlockedCustomer.filter({ store_id: store.id, phone: order.phone }, { limit: 1 }).catch(() => [])
        : Promise.resolve([]),
      db.OrderChangeLog
        .filter({ store_id: store.id, order_id: order.id }, { sort: "created_date", limit: 100 })
        .catch(() => []),
    ]);

    // كشف التكرار داخل نافذة زمنية: نفس الهاتف أو نفس المنتج في آخر 7 أيام.
    const windowStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const productIds = [...new Set(asArray(itemRows).map((item) => item.product_id).filter(Boolean))];
    const windowItems = productIds.length
      ? asArray(
          await db.OrderItem.filter({ store_id: store.id, product_id: { $in: productIds } }, { limit: 300 }).catch(() => []),
        )
      : [];
    const windowOrderIds = [...new Set(windowItems.map((item) => item.order_id).filter((id) => id && id !== order.id))];
    const windowOrders = windowOrderIds.length
      ? asArray(
          await db.Order
            .filter({ store_id: store.id, id: { $in: windowOrderIds }, created_date: { $gte: windowStart } }, { limit: 100 })
            .catch(() => []),
        )
      : [];
    const productsByOrder = {};
    windowItems.forEach((item) => {
      (productsByOrder[item.order_id] ||= []).push(item.product_name);
    });
    const duplicateMap = new Map();
    asArray(customerRows).forEach((row) => {
      if (!row?.id || row.id === order.id || row.merged_into_id) return;
      if (row.phone !== order.phone) return;
      duplicateMap.set(row.id, { ...row, reason: "phone" });
    });
    windowOrders.forEach((row) => {
      if (!row?.id || row.id === order.id || row.merged_into_id) return;
      const existing = duplicateMap.get(row.id);
      duplicateMap.set(row.id, { ...(existing || row), reason: existing ? "phone_product" : "product" });
    });
    const duplicates = [...duplicateMap.values()]
      .sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0))
      .slice(0, 12)
      .map((row) => ({
        id: row.id,
        order_number: row.order_number || "",
        customer_name: row.customer_name || "",
        phone: row.phone || "",
        status: row.status,
        total: round(row.total),
        created_date: row.created_date,
        reason: row.reason,
        products: [...new Set(productsByOrder[row.id] || [])].slice(0, 4),
      }));

    const tracks = currentTracks(order);
    const blocked = asArray(blockedRows)[0] || null;

    const detail = {
      order: {
        id: order.id,
        store_id: store.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        phone: order.phone,
        secondary_phone: order.secondary_phone || "",
        wilaya_name: order.wilaya_name || "",
        municipality: order.municipality || "",
        address: order.address || "",
        notes: order.notes || "",
        custom_answers: asArray(order.custom_answers).map((answer) => ({
          key: answer.key || "",
          label: answer.label || "",
          value: answer.value || "",
        })),
        is_test: order.is_test === true,
        form_id: order.form_id || "",
        form_type: order.form_type || "",
        spam_flags: asArray(order.spam_flags),
        fill_ms: round(order.fill_ms),
        ip_address: order.ip_address || "",
        user_agent: order.user_agent || "",
        referrer: order.referrer || "",
        duplicate_of_id: order.duplicate_of_id || "",
        duplicate_of_number: order.duplicate_of_number || "",
        store_whatsapp: store.whatsapp || "",
        store_name: store.name || "",
        status: order.status,
        confirmation_status: tracks.confirmation_status,
        delivery_status: tracks.delivery_status,
        last_status_change_at: order.last_status_change_at || order.updated_date || order.created_date,
        tags: asArray(order.tags),
        merged_into_id: order.merged_into_id || "",
        merged_at: order.merged_at || "",
        total: round(order.total),
        subtotal: round(order.subtotal),
        delivery_fee: round(order.delivery_fee),
        payment_method: order.payment_method || "cod",
        payment_status: order.payment_status || "unpaid",
        paid_at: order.paid_at || "",
        created_date: order.created_date,
        delivery_company_id: order.delivery_company_id || "",
        tracking_number: order.tracking_number || "",
        assigned_to_id: order.assigned_to_id || "",
        assigned_to_name: order.assigned_to_name || "",
        assigned_at: order.assigned_at || "",
      },
      items: asArray(itemRows).map((item) => ({
        id: item.id,
        product_name: item.product_name || "",
        variant_label: item.variant_label || "",
        quantity: round(item.quantity),
        unit_price: round(item.unit_price),
        line_total: round(item.line_total),
      })),
      history: asArray(historyRows).map((entry) => ({
        id: entry.id,
        from_status: entry.from_status || "",
        to_status: entry.to_status || "",
        note: entry.note || "",
        changed_by: entry.changed_by || "",
        created_date: entry.created_date,
      })),
      changeLog: asArray(changeRows).map((entry) => ({
        id: entry.id,
        field: entry.field || "",
        field_label: entry.field_label || entry.field || "",
        from_value: entry.from_value || "",
        to_value: entry.to_value || "",
        reason: entry.reason || "",
        changed_by: entry.changed_by || "",
        created_date: entry.created_date,
      })),
      customerOrders: asArray(customerRows).map(leanOrder),
      companies: asArray(companyRows).map((company) => ({ id: company.id, name: company.name || "" })),
      can_read_finance: hasPermission(access, "finance.read"),
      can_write_orders: hasPermission(access, "orders.write"),
      assignees,
      duplicates,
      customerSummary: {
        orders: round(customerTotal),
        delivered: round(customerDelivered),
        failed: round(customerFailed),
        returned: round(customerReturned),
        delivery_rate: round(customerTotal) ? Math.round((round(customerDelivered) / round(customerTotal)) * 100) : null,
        spent: round(deliveredAgg?.rows?.[0]?.sum_total),
        last_order: asArray(customerRows)[0]?.created_date || "",
        blocked: !!blocked,
        blocked_reason: blocked?.reason || "",
      },
    };

    if (await storeHidesPhones(db, store.id)) {
      detail.order = maskOrderPhones(detail.order);
      detail.duplicates = detail.duplicates.map(maskOrderPhones);
      detail.customerOrders = detail.customerOrders.map(maskOrderPhones);
    }

    return detail;
  });

export const bulkUpdateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_ids: z.array(z.string().min(1).max(64)).min(1).max(50),
      status: z.enum(STATUS_VALUES),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const updated = [];
    const failed = [];
    for (const id of data.order_ids) {
      try {
        const order = await applyOrderStatus({
          base44,
          user: context.user,
          order_id: id,
          status: data.status,
          note: data.note || "تغيير جماعي",
        });
        updated.push({ id, order_number: order.order_number });
      } catch (error) {
        failed.push({ id, reason: error?.message || "تعذر التحديث" });
      }
    }
    return { updated, failed };
  });

const todayKey = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });

export const getConfirmationBoard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStore(base44, context.user);
    const store = access.store;
    if (store) requirePermission(access, "orders.read");
    const today = todayKey();
    const start = `${today}T00:00:00+01:00`;

    if (!store) {
      return {
        today,
        counters: { received: 0, awaiting: 0, confirmed: 0, cancelled: 0, confirmed_value: 0, rate: null },
        queue: [],
        decisions: [],
      };
    }

    const [received, awaitingCount, confirmedToday, cancelledToday, confirmedAgg, queuePage, decisionRows] =
      await Promise.all([
        db.Order.count({ store_id: store.id, created_date: { $gte: start } }),
        db.Order.count({ store_id: store.id, status: { $in: ["new", "pending"] } }),
        db.OrderStatusHistory.count({ store_id: store.id, to_status: "confirmed", created_date: { $gte: start } }),
        db.OrderStatusHistory.count({ store_id: store.id, to_status: "cancelled", created_date: { $gte: start } }),
        db.Order.aggregate({
          query: { store_id: store.id, status: "confirmed", created_date: { $gte: start } },
          sum: ["total"],
        }).catch(() => null),
        db.Order.filter({ store_id: store.id, status: { $in: ["new", "pending"] } }, { sort: "created_date", limit: 60 }),
        db.OrderStatusHistory.filter(
          { store_id: store.id, to_status: { $in: ["confirmed", "cancelled"] }, created_date: { $gte: start } },
          { sort: "-created_date", limit: 25 },
        ),
      ]);

    // «بلا جواب» و«مرفوض» ينتقلان إلى طابور التدخل بدل قائمة التأكيد النشطة.
    const queueOrders = asArray(queuePage).filter(
      (order) => !["no_answer", "rejected"].includes(order.confirmation_status || ""),
    );
    const queueIds = queueOrders.map((order) => order.id);
    const queueItems = queueIds.length
      ? asArray(await db.OrderItem.filter({ order_id: { $in: queueIds } }, { limit: 400 }))
      : [];
    const itemsByOrder = {};
    queueItems.forEach((item) => {
      (itemsByOrder[item.order_id] ||= []).push({
        name: item.product_name,
        variant: item.variant_label || "",
        quantity: item.quantity,
      });
    });

    // محاولات المكالمة المسجلة لكل طلب في الطابور (كم مرة اتصل الفريق قبل القرار).
    const queueAttempts = queueIds.length
      ? asArray(await db.CallAttempt.filter({ order_id: { $in: queueIds } }, { limit: 400 }).catch(() => []))
      : [];
    const attemptsByOrder = {};
    queueAttempts.forEach((row) => {
      attemptsByOrder[row.order_id] = (attemptsByOrder[row.order_id] || 0) + 1;
    });

    const phones = [...new Set(queueOrders.map((order) => order.phone).filter(Boolean))];
    const samePhone = phones.length
      ? asArray(await db.Order.filter({ store_id: store.id, phone: { $in: phones } }, { limit: 500 }))
      : [];
    const phoneTally = {};
    samePhone.forEach((order) => {
      phoneTally[order.phone] = (phoneTally[order.phone] || 0) + 1;
    });

    // Risk flags: a blocked number, or a live order for the same number that
    // already contains one of these products (the customer may have sent twice).
    const queuePhones = [...new Set(queueOrders.map((order) => normalizePhone(order.phone)).filter(Boolean))];
    const riskSince = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const [blockedRows, recentOrders] = queuePhones.length
      ? await Promise.all([
          db.BlockedCustomer.filter({ store_id: store.id }, { limit: 300 }).catch(() => []),
          db.Order.filter({ store_id: store.id, created_date: { $gte: riskSince } }, { sort: "-created_date", limit: 200 }).catch(() => []),
        ])
      : [[], []];
    const recent = asArray(recentOrders);
    const otherIds = [...new Set(recent.map((order) => order.id).filter((id) => !queueIds.includes(id)))];
    const otherItems = otherIds.length
      ? asArray(await db.OrderItem.filter({ order_id: { $in: otherIds } }, { limit: 600 }).catch(() => []))
      : [];
    const risks = buildOrderRisk({
      queue: queueOrders,
      orders: recent,
      items: [...queueItems, ...otherItems],
      blocked: asArray(blockedRows),
    });

    const decisionsRaw = asArray(decisionRows);
    const decisionIds = [...new Set(decisionsRaw.map((entry) => entry.order_id).filter(Boolean))];
    const decisionOrders = decisionIds.length
      ? asArray(await db.Order.filter({ id: { $in: decisionIds } }, { limit: 60 }).catch(() => []))
      : [];
    const orderById = {};
    decisionOrders.forEach((order) => {
      orderById[order.id] = order;
    });

    const decided = confirmedToday + cancelledToday;
    const hidePhones = await storeHidesPhones(db, store.id);

    return {
      today,
      counters: {
        received,
        awaiting: awaitingCount,
        confirmed: confirmedToday,
        cancelled: cancelledToday,
        confirmed_value: round(confirmedAgg?.rows?.[0]?.sum_total),
        rate: decided ? Math.round((confirmedToday / decided) * 100) : null,
      },
      queue: queueOrders.map((order) => ({
        ...(hidePhones ? maskOrderPhones(leanOrder(order)) : leanOrder(order)),
        address: order.address || "",
        secondary_phone: hidePhones ? maskPhone(order.secondary_phone) : order.secondary_phone || "",
        notes: order.notes || "",
        previous_orders: Math.max(0, (phoneTally[order.phone] || 1) - 1),
        items: itemsByOrder[order.id] || [],
        call_attempts: attemptsByOrder[order.id] || 0,
        risk: risks[order.id] || { blocked: null, duplicate: null },
      })),
      decisions: decisionsRaw.map((entry) => {
        const order = orderById[entry.order_id] || {};
        return {
          id: entry.id,
          order_id: entry.order_id,
          order_number: order.order_number || "",
          customer_name: order.customer_name || "",
          total: round(order.total),
          status: entry.to_status,
          note: entry.note || "",
          date: entry.created_date,
        };
      }),
    };
  });

// Seller confirms money received (or records a refund) for an order paid outside the platform.
export const setOrderPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      payment_status: z.enum(["unpaid", "paid", "refunded"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStore(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب غير موجود");

    const patch = { payment_status: data.payment_status };
    if (data.payment_status === "paid") patch.paid_at = new Date().toISOString();
    if (data.payment_status === "unpaid") patch.paid_at = "";

    await db.Order.update(order.id, patch);

    await db.OrderStatusHistory.create({
      store_id: store.id,
      order_id: order.id,
      from_status: order.status,
      to_status: order.status,
      note:
        data.payment_status === "paid"
          ? "تم تأكيد استلام الدفع"
          : data.payment_status === "refunded"
            ? "تم تسجيل استرجاع المبلغ"
            : "تم إرجاع حالة الدفع إلى بانتظار الدفع",
      changed_by: context.user.full_name || context.user.email || "",
    });

    return { id: order.id, payment_status: data.payment_status };
  });

// Assign one or many orders across the confirmation team (least-loaded first,
// or a specific member when one is chosen).
export const assignOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_ids: z.array(z.string().min(1).max(64)).min(1).max(50),
      member_id: z.string().max(64).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStore(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const assignees = await loadAssignees(db, store.id);
    if (!assignees.length) return { assigned: 0, unassigned: data.order_ids.length, reason: "no_members" };

    let fixed = null;
    if (data.member_id) {
      fixed = assignees.find((member) => member.id === data.member_id) || null;
      if (!fixed) throw Object.assign(new Error("العضو غير متاح للإسناد"), { status: 400 });
    }

    const tally = await openOrderTally(db, store.id);
    const orders = asArray(
      await db.Order.filter({ store_id: store.id, id: { $in: data.order_ids } }, { limit: 50 }),
    );

    for (const order of orders) {
      const assignee = fixed || pickAssignee(assignees, tally);
      await assignOrderTo(db, { storeId: store.id, order, assignee });
      tally[assignee.id] = (tally[assignee.id] || 0) + 1;
    }

    return {
      assigned: orders.length,
      unassigned: Math.max(0, data.order_ids.length - orders.length),
      reason: "",
    };
  });