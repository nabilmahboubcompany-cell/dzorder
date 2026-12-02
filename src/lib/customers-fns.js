import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { isValidDzPhone, normalizeDzPhone } from "@/lib/phone";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const leanCustomer = (customer) => ({
  id: customer.id,
  full_name: customer.full_name || "",
  phone: customer.phone || "",
  secondary_phone: customer.secondary_phone || "",
  wilaya_code: customer.wilaya_code || "",
  wilaya_name: customer.wilaya_name || "",
  municipality: customer.municipality || "",
  address: customer.address || "",
  notes: customer.notes || "",
  tags: asArray(customer.tags),
  last_order_date: customer.last_order_date || customer.created_date,
});

function buildStats(base44Entities, customer, maps) {
  const id = customer.id;
  const total = maps.total[id] || { count: 0, sum: 0 };
  const delivered = maps.delivered[id] || { count: 0, sum: 0 };
  const cancelled = maps.cancelled[id] || 0;
  const refused = maps.refused[id] || 0;
  const ordersCount = total.count || round(customer.orders_count);
  const totalSpent = total.sum || round(customer.total_spent);
  return {
    orders_count: ordersCount,
    delivered_count: delivered.count,
    delivered_revenue: delivered.sum,
    cancelled_count: cancelled,
    refused_count: refused,
    total_spent: totalSpent,
    avg_order_value: ordersCount ? Math.round(totalSpent / ordersCount) : 0,
    delivery_rate: ordersCount ? Math.round((delivered.count / ordersCount) * 100) : null,
    ltv: delivered.sum,
  };
}

/** One aggregate per status family, joined in memory with the customer list. */
async function loadOrderMaps(db, storeId) {
  const [totalAgg, deliveredAgg, cancelledAgg, refusedAgg] = await Promise.all([
    db.Order.aggregate({ query: { store_id: storeId }, groupBy: "customer_id", sum: ["total"] }),
    db.Order.aggregate({
      query: { store_id: storeId, status: "delivered" },
      groupBy: "customer_id",
      sum: ["total"],
    }),
    db.Order.aggregate({
      query: { store_id: storeId, status: { $in: ["cancelled", "returned"] } },
      groupBy: "customer_id",
    }),
    db.Order.aggregate({ query: { store_id: storeId, status: "refused" }, groupBy: "customer_id" }),
  ]);

  const total = {};
  (totalAgg?.rows ?? []).forEach((row) => {
    if (!row.customer_id) return;
    total[row.customer_id] = { count: row.count || 0, sum: round(row.sum_total) };
  });
  const delivered = {};
  (deliveredAgg?.rows ?? []).forEach((row) => {
    if (!row.customer_id) return;
    delivered[row.customer_id] = { count: row.count || 0, sum: round(row.sum_total) };
  });
  const cancelled = {};
  (cancelledAgg?.rows ?? []).forEach((row) => {
    if (!row.customer_id) return;
    cancelled[row.customer_id] = row.count || 0;
  });
  const refused = {};
  (refusedAgg?.rows ?? []).forEach((row) => {
    if (!row.customer_id) return;
    refused[row.customer_id] = row.count || 0;
  });
  return { total, delivered, cancelled, refused };
}

// شرائح محسوبة على الخادم: VIP (3 تسليمات+ ومعدل تسليم 70%+)،
// خطر (40%+ فشل مع طلبين على الأقل)، ومكرر (طلبان+).
function classify(stats, highValueThreshold) {
  const segments = [];
  const total = stats.orders_count || 0;
  const delivered = stats.delivered_count || 0;
  const failed = (stats.cancelled_count || 0) + (stats.refused_count || 0);
  const deliveryRate = total ? delivered / total : 0;
  const failRate = total ? failed / total : 0;

  if (delivered >= 3 && deliveryRate >= 0.7) segments.push("vip");
  if (stats.orders_count <= 1) segments.push("new");
  if (stats.orders_count >= 2) segments.push("returning");
  if (stats.orders_count >= 4) segments.push("frequent");
  if (stats.total_spent >= highValueThreshold) segments.push("high_value");
  if (total >= 2 && failRate >= 0.4) segments.push("risk");
  if (stats.cancelled_count > 0) segments.push("cancelled");
  if (stats.refused_count > 0) segments.push("refused");
  return segments;
}

export const listCustomers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        search: z.string().max(60).optional().nullable(),
        segment: z.string().max(20).optional().nullable(),
        wilaya: z.string().max(8).optional().nullable(),
        sort: z.string().max(20).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "customers.read");
    const canReadFinance = hasPermission(access, "finance.read");
    const store = access.store;
    if (!store) return { items: [], counts: {}, totals: {} };

    const [customerPage, maps] = await Promise.all([
      db.Customer.filter({ store_id: store.id }, { limit: 400, sort: "-last_order_date" }),
      loadOrderMaps(db, store.id),
    ]);

    const enriched = asArray(customerPage).map((customer) => ({
      ...leanCustomer(customer),
      ...buildStats(db, customer, maps),
    }));

    const spent = enriched.map((item) => item.total_spent).sort((a, b) => a - b);
    const highValueThreshold = Math.max(10000, spent[Math.floor(spent.length * 0.75)] || 0);
    const withSegments = enriched.map((item) => ({
      ...item,
      segments: classify(item, highValueThreshold),
    }));

    const all = withSegments;
    const counts = {
      all: all.length,
      new: all.filter((c) => c.segments.includes("new")).length,
      returning: all.filter((c) => c.segments.includes("returning")).length,
      frequent: all.filter((c) => c.segments.includes("frequent")).length,
      high_value: canReadFinance ? all.filter((c) => c.segments.includes("high_value")).length : 0,
      vip: all.filter((c) => c.segments.includes("vip")).length,
      risk: all.filter((c) => c.segments.includes("risk")).length,
      cancelled: all.filter((c) => c.segments.includes("cancelled")).length,
      refused: all.filter((c) => c.segments.includes("refused")).length,
    };

    const term = String(input.search || "").trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    let items = all;
    if (input.segment && input.segment !== "all") {
      items = items.filter((customer) => customer.segments.includes(input.segment));
    }
    if (input.wilaya) items = items.filter((customer) => customer.wilaya_code === input.wilaya);
    if (term) {
      items = items.filter((customer) =>
        [customer.full_name, customer.phone, customer.wilaya_name, customer.municipality, customer.address].some(
          (value) => String(value || "").toLowerCase().includes(term),
        ) || (digits && String(customer.phone || "").includes(digits)),
      );
    }

    const sorters = {
      recent: (a, b) => new Date(b.last_order_date || 0) - new Date(a.last_order_date || 0),
      spent: canReadFinance ? (a, b) => b.total_spent - a.total_spent : () => 0,
      orders: (a, b) => b.orders_count - a.orders_count,
      name: (a, b) => String(a.full_name).localeCompare(String(b.full_name), "ar"),
    };
    items = [...items].sort(sorters[input.sort] || sorters.recent);

    const safeItems = canReadFinance ? items : items.map((item) => ({
      ...item,
      total_spent: null,
      delivered_revenue: null,
      avg_order_value: null,
      ltv: null,
      segments: item.segments.filter((segment) => segment !== "high_value"),
    }));

    return {
      items: safeItems,
      counts,
      can_read_finance: canReadFinance,
      totals: {
        customers: all.length,
        revenue: canReadFinance ? all.reduce((sum, item) => sum + item.delivered_revenue, 0) : null,
        spent: canReadFinance ? all.reduce((sum, item) => sum + item.total_spent, 0) : null,
        avg: canReadFinance && all.length ? Math.round(all.reduce((sum, item) => sum + item.total_spent, 0) / all.length) : null,
        highValueThreshold: canReadFinance ? highValueThreshold : null,
      },
    };
  });

export const getCustomerDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "customers.read");
    const canReadFinance = hasPermission(access, "finance.read");
    const store = access.store;
    if (!store) return null;

    const customer = await db.Customer.get(data.id).catch(() => null);
    if (!customer || customer.store_id !== store.id) return null;

    const orderPage = await db.Order.filter(
      {
        store_id: store.id,
        $or: [{ customer_id: customer.id }, ...(customer.phone ? [{ phone: customer.phone }] : [])],
      },
      { sort: "-created_date", limit: 200 },
    );
    const orders = asArray(orderPage);
    const delivered = orders.filter((order) => order.status === "delivered");
    const cancelled = orders.filter((order) => ["cancelled", "returned"].includes(order.status));
    const refused = orders.filter((order) => order.status === "refused");
    const returned = orders.filter((order) => order.status === "returned");
    const spent = orders.reduce((sum, order) => sum + round(order.total), 0);
    const deliveredRevenue = delivered.reduce((sum, order) => sum + round(order.total), 0);
    const stats = {
      orders_count: orders.length,
      delivered_count: delivered.length,
      cancelled_count: cancelled.length,
      refused_count: refused.length,
      returned_count: returned.length,
      delivery_rate: orders.length ? Math.round((delivered.length / orders.length) * 100) : null,
      total_spent: canReadFinance ? spent : null,
      delivered_revenue: canReadFinance ? deliveredRevenue : null,
      ltv: canReadFinance ? deliveredRevenue : null,
      avg_order_value: canReadFinance && orders.length ? Math.round(spent / orders.length) : null,
      last_order_date: orders[0]?.created_date || customer.last_order_date,
    };

    // سجل تواصل موحّد: مكالمات + رسائل + ملاحظات، مرتب من الأحدث.
    const [callRows, messageRows, blockedRows] = await Promise.all([
      db.CallAttempt.filter({ store_id: store.id, phone: customer.phone }, { sort: "-called_at", limit: 40 }).catch(() => []),
      db.CampaignRecipient
        .filter({ store_id: store.id, phone: customer.phone }, { sort: "-created_date", limit: 40 })
        .catch(() => []),
      db.BlockedCustomer.filter({ store_id: store.id, phone: customer.phone }, { limit: 1 }).catch(() => []),
    ]);
    const communication = [
      ...asArray(callRows).map((row) => ({
        id: `call-${row.id}`,
        type: "call",
        title: row.outcome || "مكالمة",
        body: row.note || "",
        meta: row.agent_name || "",
        date: row.called_at || row.created_date,
      })),
      ...asArray(messageRows).map((row) => ({
        id: `msg-${row.id}`,
        type: "message",
        title: `${row.channel === "sms" ? "رسالة SMS" : "واتساب"} — ${row.status || "pending"}`,
        body: row.body || "",
        meta: row.campaign_name || row.rule_name || "",
        date: row.sent_at || row.created_date,
      })),
      ...(customer.notes
        ? [{ id: "note-customer", type: "note", title: "ملاحظة داخلية", body: customer.notes, meta: "", date: customer.updated_date || customer.created_date }]
        : []),
      ...orders
        .filter((order) => order.notes)
        .map((order) => ({
          id: `note-${order.id}`,
          type: "note",
          title: `ملاحظة الطلب ${order.order_number}`,
          body: order.notes,
          meta: "",
          date: order.created_date,
        })),
    ]
      .filter((entry) => entry.body || entry.title)
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 40);
    const blocked = asArray(blockedRows)[0] || null;

    return {
      customer: leanCustomer(customer),
      stats,
      segments: canReadFinance ? classify(stats, 10000) : classify(stats, 10000).filter((segment) => segment !== "high_value"),
      can_read_finance: canReadFinance,
      communication,
      blocked: blocked ? { reason: blocked.reason || "محظور", blocked_by: blocked.blocked_by || "" } : null,
      orders: orders.map((order) => ({
        id: order.id,
        order_number: order.order_number,
        status: order.status,
        total: canReadFinance ? round(order.total) : null,
        items_count: order.items_count || 0,
        payment_method: order.payment_method || "cod",
        wilaya_name: order.wilaya_name || "",
        created_date: order.created_date,
      })),
    };
  });

export const createCustomer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    full_name: z.string().trim().min(2).max(100),
    phone: z.string().min(8).max(24),
    secondary_phone: z.string().max(24).optional().nullable(),
    wilaya_code: z.string().max(8).optional().nullable(),
    municipality: z.string().max(100).optional().nullable(),
    address: z.string().max(300).optional().nullable(),
    notes: z.string().max(1000).optional().nullable(),
    tags: z.array(z.string().trim().min(1).max(24)).max(10).optional(),
  }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "customers.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const db = base44.asServiceRole.entities;
    const phone = normalizeDzPhone(data.phone);
    if (!isValidDzPhone(phone)) throw new Error("رقم الهاتف غير صحيح، مثال: 0551234567");

    const secondaryPhone = data.secondary_phone ? normalizeDzPhone(data.secondary_phone) : "";
    if (secondaryPhone && !isValidDzPhone(secondaryPhone)) throw new Error("رقم الهاتف الثانوي غير صحيح");

    const duplicate = asArray(await db.Customer.filter({ store_id: store.id, phone }, { limit: 2 }))[0];
    if (duplicate) throw new Error("رقم الهاتف مسجّل مسبقاً لزبون آخر");

    const wilayaCode = data.wilaya_code || "";
    const wilaya = wilayaCode ? asArray(await db.Wilaya.filter({ code: wilayaCode }, { limit: 1 }))[0] : null;
    if (wilayaCode && !wilaya) throw new Error("الولاية المحددة غير صالحة");

    const created = await db.Customer.create({
      store_id: store.id,
      full_name: data.full_name.trim(),
      phone,
      secondary_phone: secondaryPhone,
      wilaya_code: wilayaCode,
      wilaya_name: wilaya?.name_ar || "",
      municipality: data.municipality?.trim() || "",
      address: data.address?.trim() || "",
      notes: data.notes?.trim() || "",
      tags: [...new Set((data.tags || []).map((tag) => tag.trim()).filter(Boolean))],
    });
    return { id: created.id };
  });

export const updateCustomer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      notes: z.string().max(1000).optional().nullable(),
      tags: z.array(z.string().max(24)).max(10).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "customers.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const customer = await db.Customer.get(data.id).catch(() => null);
    if (!customer || customer.store_id !== store.id) throw new Error("الزبون غير موجود في متجرك");

    const patch = {};
    if (data.notes !== undefined) patch.notes = data.notes || "";
    if (data.tags !== undefined) patch.tags = data.tags.map((tag) => tag.trim()).filter(Boolean);
    await db.Customer.update(customer.id, patch);
    return { id: customer.id };
  });