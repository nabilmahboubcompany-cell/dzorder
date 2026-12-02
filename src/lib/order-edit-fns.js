import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { applyOrderStatus } from "@/lib/order-status.server";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "");

const waNumber = (phone) => {
  const clean = digits(phone);
  if (!clean) return "";
  if (clean.startsWith("213")) return clean;
  if (clean.startsWith("0")) return `213${clean.slice(1)}`;
  return clean;
};

const CUSTOMER_LABELS = {
  customer_name: "اسم الزبون",
  phone: "الهاتف",
  secondary_phone: "الهاتف الثانوي",
  wilaya_code: "الولاية",
  municipality: "البلدية",
  address: "العنوان",
  notes: "ملاحظة الطلب",
};

// Every edit made from the order page lands here: one log row per changed
// field, so the timeline shows what changed, from what, to what, by whom.
export const updateOrderDetails = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      customer_name: z.string().min(2).max(80),
      phone: z.string().min(8).max(20),
      secondary_phone: z.string().max(20).optional().nullable(),
      wilaya_code: z.string().max(8).optional().nullable(),
      municipality: z.string().max(80).optional().nullable(),
      address: z.string().max(300).optional().nullable(),
      notes: z.string().max(400).optional().nullable(),
      custom_answers: z
        .array(z.object({ key: z.string().max(40), label: z.string().max(60), value: z.string().max(500) }))
        .max(40)
        .optional()
        .nullable(),
      reason: z.string().max(200).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const next = {
      customer_name: data.customer_name.trim(),
      phone: digits(data.phone).slice(-9),
      secondary_phone: (data.secondary_phone || "").trim(),
      wilaya_code: (data.wilaya_code || "").trim(),
      municipality: (data.municipality || "").trim(),
      address: (data.address || "").trim(),
      notes: (data.notes || "").trim(),
    };

    if (next.wilaya_code && next.wilaya_code !== (order.wilaya_code || "")) {
      const wilaya = asArray(await db.Wilaya.filter({ code: next.wilaya_code }))[0];
      next.wilaya_name = wilaya?.name_ar || order.wilaya_name || "";
    }

    const logs = [];
    Object.entries(CUSTOMER_LABELS).forEach(([key, label]) => {
      if (!(key in next)) return;
      const before = String(order[key] ?? "");
      const after = String(next[key] ?? "");
      if (before === after) return;
      logs.push({ field: key, field_label: label, from_value: before, to_value: after });
    });

    const oldAnswers = new Map(asArray(order.custom_answers).map((answer) => [answer.key, answer]));
    const newAnswers = (data.custom_answers || []).map((answer) => ({
      key: answer.key,
      label: answer.label,
      value: String(answer.value || "").slice(0, 500),
    }));
    newAnswers.forEach((answer) => {
      const before = oldAnswers.get(answer.key);
      if (!before) {
        logs.push({ field: answer.key, field_label: answer.label, from_value: "", to_value: answer.value });
        return;
      }
      if (String(before.value || "") !== answer.value) {
        logs.push({
          field: answer.key,
          field_label: before.label || answer.label,
          from_value: String(before.value || ""),
          to_value: answer.value,
        });
      }
    });

    if (!logs.length) return { updated: 0 };

    await db.Order.update(order.id, {
      ...next,
      custom_answers: newAnswers.length ? newAnswers : asArray(order.custom_answers),
    });

    await db.OrderChangeLog.bulkCreate(
      logs.map((entry) => ({
        store_id: access.store.id,
        order_id: order.id,
        field: entry.field,
        field_label: entry.field_label,
        from_value: entry.from_value,
        to_value: entry.to_value,
        reason: (data.reason || "").trim(),
        changed_by: context.user.full_name || context.user.email || "",
        changed_by_id: context.user.id,
      })),
    );

    return { updated: logs.length };
  });

// Rebuild the WhatsApp confirmation from the store template and record that it
// was sent, so the order timeline stays complete.
export const resendOrderConfirmation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }
    const items = asArray(await db.OrderItem.filter({ store_id: access.store.id, order_id: order.id }, { limit: 50 }));

    const lines = items
      .map((item) => `• ${item.product_name}${item.variant_label ? ` (${item.variant_label})` : ""} × ${round(item.quantity)}`)
      .join("\n");

    const message = [
      `مرحباً ${order.customer_name}،`,
      `تأكيد طلبك ${order.order_number} من ${access.store.name}:`,
      lines,
      `الإجمالي: ${round(order.total)} دج — الدفع عند الاستلام.`,
      "سنتصل بك لتأكيد موعد التوصيل.",
    ]
      .filter(Boolean)
      .join("\n");

    await db.OrderChangeLog.create({
      store_id: access.store.id,
      order_id: order.id,
      field: "confirmation",
      field_label: "تأكيد واتساب",
      from_value: "",
      to_value: "إعادة إرسال رسالة التأكيد",
      reason: "",
      changed_by: context.user.full_name || context.user.email || "",
      changed_by_id: context.user.id,
    });

    return {
      message,
      wa_url: `https://wa.me/${waNumber(order.phone)}?text=${encodeURIComponent(message)}`,
    };
  });

// Status tags are private to the seller: never exposed on the storefront or the
// tracking page, only inside the order screen.
export const getOrderTagPanel = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { enabled: false, statuses: [], reasons: [], tag: null, cancellation: null };

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const [settingRows, statusRows, reasonRows, tagRows, cancelRows] = await Promise.all([
      db.StoreSetting.filter({ store_id: access.store.id }, { limit: 1 }).catch(() => []),
      db.CustomStatus.filter({ store_id: access.store.id }, { sort: "position", limit: 60 }).catch(() => []),
      db.CancellationReason.filter({ store_id: access.store.id }, { sort: "sort_order", limit: 60 }).catch(() => []),
      db.OrderStatusTag.filter({ store_id: access.store.id, order_id: order.id }, { limit: 1 }).catch(() => []),
      db.OrderCancellation.filter({ store_id: access.store.id, order_id: order.id }, { limit: 1 }).catch(() => []),
    ]);

    const setting = asArray(settingRows)[0] || {};
    const tag = asArray(tagRows)[0] || null;
    const cancellation = asArray(cancelRows)[0] || null;

    return {
      enabled: setting.status_tags_enabled === true,
      statuses: asArray(statusRows).map((row) => ({
        id: row.id,
        name: row.name || "",
        color: row.color || "gray",
      })),
      reasons: asArray(reasonRows).map((row) => ({ id: row.id, label: row.label || "" })),
      tag: tag ? { id: tag.id, label: tag.label || "", color: tag.color || "gray" } : null,
      cancellation: cancellation
        ? { label: cancellation.reason_label || "", note: cancellation.note || "" }
        : null,
    };
  });

export const setOrderStatusTag = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64), status_id: z.string().max(64).optional().default("") }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }
    const existing = asArray(
      await db.OrderStatusTag.filter({ store_id: access.store.id, order_id: order.id }, { limit: 1 }),
    )[0];

    if (!data.status_id) {
      if (existing) await db.OrderStatusTag.delete(existing.id);
      return { tag: null };
    }

    const status = await db.CustomStatus.get(data.status_id).catch(() => null);
    if (!status || status.store_id !== access.store.id) throw new Error("الحالة غير موجودة");

    const payload = {
      store_id: access.store.id,
      order_id: order.id,
      status_id: status.id,
      label: status.name,
      color: status.color || "gray",
    };
    if (existing) await db.OrderStatusTag.update(existing.id, payload);
    else await db.OrderStatusTag.create(payload);
    return { tag: { label: status.name, color: status.color || "gray" } };
  });

export const cancelOrderWithReason = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      reason_id: z.string().max(64).optional().default(""),
      note: z.string().max(300).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const reason = data.reason_id
      ? await db.CancellationReason.get(data.reason_id).catch(() => null)
      : null;
    if (reason && reason.store_id !== access.store.id) throw new Error("السبب غير موجود");
    const label = reason?.label || (data.note || "").trim() || "بدون سبب";

    if (order.status !== "cancelled") {
      await applyOrderStatus({
        base44,
        user: context.user,
        order_id: order.id,
        status: "cancelled",
        note: `سبب الإلغاء: ${label}`,
      });
    }

    const existing = asArray(
      await db.OrderCancellation.filter({ store_id: access.store.id, order_id: order.id }, { limit: 1 }),
    )[0];
    const payload = {
      store_id: access.store.id,
      order_id: order.id,
      order_number: order.order_number,
      reason_id: reason?.id || "",
      reason_label: label,
      note: (data.note || "").trim(),
      lost_total: round(order.total),
      cancelled_by: context.user.full_name || context.user.email || "",
    };
    if (existing) await db.OrderCancellation.update(existing.id, payload);
    else await db.OrderCancellation.create(payload);

    if (reason) {
      await db.CancellationReason.update(reason.id, { usage_count: round(reason.usage_count) + 1 });
    }
    return { cancelled: true, reason: label };
  });