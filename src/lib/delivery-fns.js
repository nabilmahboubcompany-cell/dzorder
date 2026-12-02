import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { settleOrderRevenue } from "@/lib/ledger.server";
import { applyOrderStatus } from "@/lib/order-status.server";
import { mapShipmentStatusToOrderStatus, shipmentOutstanding } from "@/lib/delivery-domain.js";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const leanShipment = (shipment, canReadFinance = false) => ({
  id: shipment.id,
  order_id: shipment.order_id,
  order_number: shipment.order_number || "",
  customer_name: shipment.customer_name || "",
  phone: shipment.phone || "",
  wilaya_code: shipment.wilaya_code || "",
  wilaya_name: shipment.wilaya_name || "",
  municipality: shipment.municipality || "",
  address: shipment.address || "",
  delivery_company_id: shipment.delivery_company_id || "",
  delivery_company_name: shipment.delivery_company_name || "",
  delivery_type: shipment.delivery_type || "home",
  delivery_fee: round(shipment.delivery_fee),
  tracking_number: shipment.tracking_number || "",
  label_url: shipment.label_url || "",
  shipping_cost: round(shipment.shipping_cost),
  carrier_integration_id: shipment.carrier_integration_id || "",
  carrier_provider: shipment.carrier_provider || "",
  carrier_status: shipment.carrier_status || "",
  carrier_status_label: shipment.carrier_status_label || "",
  carrier_error: shipment.carrier_error || "",
  carrier_synced_at: shipment.carrier_synced_at || "",
  confirmed_at: shipment.confirmed_at || "",
  cancelled_at: shipment.cancelled_at || "",
  cancel_reason: shipment.cancel_reason || "",
  manifest_ref: shipment.manifest_ref || "",
  last_status_change_at: shipment.last_status_change_at || "",
  shipped_date: shipment.shipped_date || "",
  delivered_date: shipment.delivered_date || "",
  cod_amount: round(shipment.cod_amount),
  collected_amount: round(shipment.collected_amount ?? shipment.cod_amount),
  transferred_amount: canReadFinance ? round(shipment.transferred_amount) : null,
  transferred_date: canReadFinance ? shipment.transferred_date || "" : "",
  outstanding: canReadFinance ? shipmentOutstanding(shipment) : null,
  status: shipment.status || "pending",
  notes: shipment.notes || "",
  created_date: shipment.created_date,
});

export const getDeliveryWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        company: z.string().max(64).optional().nullable(),
        status: z.string().max(20).optional().nullable(),
        wilaya: z.string().max(8).optional().nullable(),
        search: z.string().max(60).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.read");
    const store = access.store;
    if (!store) return null;
    const canReadFinance = hasPermission(access, "finance.read");
    const canWriteDelivery = hasPermission(access, "delivery.write");

    const query = { store_id: store.id };
    if (input.company) query.delivery_company_id = input.company;
    if (input.status) query.status = input.status;
    if (input.wilaya) query.wilaya_code = input.wilaya;

    const term = String(input.search || "").trim();
    if (term) {
      const digits = term.replace(/\D/g, "");
      query.$or = [
        { order_number: { $regex: term.toUpperCase() } },
        { customer_name: { $regex: term } },
        { tracking_number: { $regex: term } },
        ...(digits ? [{ phone: { $regex: digits } }] : []),
      ];
    }

    const [shipmentPage, companies, rates, wilayas, totalsAgg] = await Promise.all([
      db.Shipment.filter(query, { sort: "-created_date", limit: 200 }),
      db.DeliveryCompany.filter({ store_id: store.id }, { limit: 50 }),
      db.DeliveryRate.filter({ store_id: store.id }, { limit: 400 }),
      db.Wilaya.list({ sort: "code", limit: 100 }),
      db.Shipment.aggregate({
        query: { store_id: store.id },
        groupBy: "status",
        sum: ["cod_amount", "collected_amount", "transferred_amount"],
      }).catch(() => ({ rows: [] })),
    ]);

    const stats = { pending: 0, shipped: 0, delivered: 0, returned: 0, cod: 0, collected: 0, transferred: 0, outstanding: 0 };
    (totalsAgg?.rows ?? []).forEach((row) => {
      stats[row.status] = row.count || 0;
      stats.cod += round(row.sum_cod_amount);
      stats.collected += round(row.sum_collected_amount);
      stats.transferred += round(row.sum_transferred_amount);
    });
    const deliveredRow = (totalsAgg?.rows ?? []).find((row) => row.status === "delivered");
    stats.outstanding = Math.max(
      0,
      round(deliveredRow?.sum_cod_amount) - round(deliveredRow?.sum_transferred_amount),
    );

    return {
      shipments: asArray(shipmentPage).map((shipment) => leanShipment(shipment, canReadFinance)),
      companies: asArray(companies).map((company) => ({
        id: company.id,
        name: company.name,
        phone: company.phone || "",
        base_price: round(company.base_price),
        return_price: round(company.return_price),
        is_active: company.is_active !== false,
      })),
      rates: asArray(rates).map((rate) => ({
        id: rate.id,
        delivery_company_id: rate.delivery_company_id || "",
        delivery_company_name: rate.delivery_company_name || "",
        wilaya_code: rate.wilaya_code,
        wilaya_name: rate.wilaya_name || "",
        delivery_type: rate.delivery_type || "home",
        price: round(rate.price),
        is_active: rate.is_active !== false,
      })),
      wilayas: asArray(wilayas).map((wilaya) => ({ code: wilaya.code, name_ar: wilaya.name_ar })),
      stats: canReadFinance ? stats : { ...stats, cod: null, collected: null, transferred: null, outstanding: null },
      can_read_finance: canReadFinance,
      can_write_delivery: canWriteDelivery,
      store: { name: store.name, phone: store.phone || "" },
    };
  });

export const updateShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      delivery_company_id: z.string().max(64).optional().nullable(),
      tracking_number: z.string().max(80).optional().nullable(),
      shipped_date: z.string().max(20).optional().nullable(),
      delivered_date: z.string().max(20).optional().nullable(),
      status: z
        .enum(["draft", "pending", "shipped", "in_transit", "out_for_delivery", "delivered", "returned", "refused", "cancelled"])
        .optional()
        .nullable(),
      delivery_type: z.enum(["home", "office"]).optional().nullable(),
      transferred_amount: z.number().min(0).max(100000000).optional().nullable(),
      notes: z.string().max(400).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.write");
    if (data.transferred_amount !== undefined) {
      requirePermission(access, "finance.read");
      requirePermission(access, "finance.write");
    }
    const canReadFinance = hasPermission(access, "finance.read");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const shipment = await db.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.store_id !== store.id) throw new Error("الشحنة غير موجودة في متجرك");

    const patch = {};
    if (data.tracking_number !== undefined) patch.tracking_number = data.tracking_number || "";
    if (data.notes !== undefined) patch.notes = data.notes || "";
    if (data.delivery_type) patch.delivery_type = data.delivery_type;
    if (data.shipped_date !== undefined) patch.shipped_date = data.shipped_date || "";
    if (data.delivered_date !== undefined) patch.delivered_date = data.delivered_date || "";

    if (data.delivery_company_id !== undefined) {
      if (!data.delivery_company_id) {
        patch.delivery_company_id = "";
        patch.delivery_company_name = "";
      } else {
        const company = await db.DeliveryCompany.get(data.delivery_company_id).catch(() => null);
        if (!company || company.store_id !== store.id) throw new Error("شركة التوصيل غير صالحة");
        patch.delivery_company_id = company.id;
        patch.delivery_company_name = company.name;
      }
    }

    const order = await db.Order.get(shipment.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب المرتبط بالشحنة غير موجود في متجرك");

    const targetOrderStatus = mapShipmentStatusToOrderStatus(data.status);
    if (
      targetOrderStatus &&
      order.status !== targetOrderStatus &&
      !(targetOrderStatus === "returned" && order.status === "refused")
    ) {
      await applyOrderStatus({
        base44,
        user: context.user,
        order_id: order.id,
        status: targetOrderStatus,
        note: data.notes || "",
        permissionKey: "delivery.write",
      });
    }

    const latestShipment = await db.Shipment.get(shipment.id).catch(() => shipment);
    const now = new Date().toISOString();

    if (data.status) {
      if (data.status === "pending" && shipment.status !== "pending") {
        throw new Error("لا يمكن إعادة شحنة بدأت رحلتها إلى حالة الانتظار");
      }
      patch.status = data.status;
      if (data.status === "shipped" && !patch.shipped_date && !latestShipment.shipped_date) {
        patch.shipped_date = now;
      }
      if (data.status === "delivered") {
        patch.delivered_date = patch.delivered_date || latestShipment.delivered_date || now;
        if (latestShipment.collected_amount == null) patch.collected_amount = (order.payment_method || "cod") === "cod" ? round(order.total) : 0;
      }
    }

    if (data.transferred_amount !== undefined && data.transferred_amount !== null) {
      const amount = round(data.transferred_amount);
      const collected = round(latestShipment.collected_amount ?? ((order.payment_method || "cod") === "cod" ? (data.status === "delivered" ? order.total : latestShipment.cod_amount) : 0));
      const currentTransferred = round(latestShipment.transferred_amount);
      if (amount < currentTransferred) throw new Error("لا يمكن تخفيض مبلغ تم تسجيل تحويله سابقاً");
      if (amount > currentTransferred && latestShipment.status !== "delivered" && data.status !== "delivered") {
        throw new Error("لا يمكن تسجيل تحويل شركة التوصيل قبل تسليم الشحنة");
      }
      if (amount > collected) throw new Error("المبلغ المحوّل لا يمكن أن يتجاوز المبلغ المحصّل");
      patch.transferred_amount = amount;
      if (amount > currentTransferred) patch.transferred_date = now;
    }

    const updated = await db.Shipment.update(shipment.id, patch);
    const collectedTotal = round(updated.collected_amount ?? updated.cod_amount);
    if (collectedTotal > 0 && round(updated.transferred_amount) >= collectedTotal) {
      await settleOrderRevenue({
        base44,
        order_id: shipment.order_id,
        reference: "تحويل شركة التوصيل " + (updated.delivery_company_name || shipment.order_number),
        received_amount: round(updated.transferred_amount),
      });
    }

    return leanShipment(updated, canReadFinance);
  });

export const getShipmentDetail = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.read");
    const store = access.store;
    if (!store) return null;
    const canReadFinance = hasPermission(access, "finance.read");
    const canWriteDelivery = hasPermission(access, "delivery.write");
    const canWriteFinance = canReadFinance && hasPermission(access, "finance.write");

    const shipment = await db.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.store_id !== store.id) return null;

    const [order, itemPage, companyRows] = await Promise.all([
      db.Order.get(shipment.order_id).catch(() => null),
      db.OrderItem.filter({ store_id: store.id, order_id: shipment.order_id }, { limit: 100 }),
      db.DeliveryCompany.filter({ store_id: store.id }, { limit: 50 }),
    ]);

    const safeOrder = order?.store_id === store.id ? order : null;
    return {
      shipment: leanShipment(shipment, canReadFinance),
      order: safeOrder
        ? {
            id: order.id,
            order_number: order.order_number,
            customer_name: order.customer_name,
            phone: order.phone,
            wilaya_name: order.wilaya_name,
            municipality: order.municipality,
            address: order.address,
            subtotal: round(order.subtotal),
            delivery_fee: round(order.delivery_fee),
            total: round(order.total),
            payment_method: order.payment_method || "cod",
            status: order.status,
            notes: order.notes || "",
            created_date: order.created_date,
          }
        : null,
      items: asArray(itemPage).map((item) => ({
        id: item.id,
        product_name: item.product_name,
        variant_label: item.variant_label || "",
        quantity: round(item.quantity),
        unit_price: round(item.unit_price),
        line_total: round(item.line_total),
      })),
      companies: asArray(companyRows).map((company) => ({
        id: company.id,
        name: company.name || "",
        phone: company.phone || "",
        base_price: round(company.base_price),
        return_price: round(company.return_price),
        is_active: company.is_active !== false,
      })),
      can_read_finance: canReadFinance,
      can_write_delivery: canWriteDelivery,
      can_write_finance: canWriteFinance,
      store: {
        id: store.id,
        name: store.name,
        phone: store.phone || "",
        address: store.address || "",
        logo_url: store.logo_url || "",
        wilaya_name: store.wilaya_name || "",
      },
    };
  });

export const saveDeliveryCompany = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().max(64).optional().nullable(),
    name: z.string().trim().min(2).max(80),
    phone: z.string().max(30).optional().nullable(),
    base_price: z.number().min(0).max(100000).optional(),
    return_price: z.number().min(0).max(100000).optional(),
    is_active: z.boolean().optional(),
    notes: z.string().max(300).optional().nullable(),
  }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const db = base44.asServiceRole.entities;
    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      phone: data.phone || "",
      base_price: round(data.base_price),
      return_price: round(data.return_price),
      is_active: data.is_active !== false,
      notes: data.notes || "",
    };

    if (data.id) {
      const existing = await db.DeliveryCompany.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("شركة التوصيل غير موجودة");
      await db.DeliveryCompany.update(existing.id, payload);
      return { id: existing.id };
    }

    const duplicate = asArray(await db.DeliveryCompany.filter({ store_id: store.id, name: payload.name }, { limit: 5 }))[0];
    if (duplicate) throw new Error("شركة بهذا الاسم موجودة مسبقاً");
    const created = await db.DeliveryCompany.create(payload);
    return { id: created.id };
  });

export const saveDeliveryRate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      delivery_company_id: z.string().max(64).optional().nullable(),
      wilaya_code: z.string().min(1).max(8),
      delivery_type: z.enum(["home", "office"]),
      price: z.number().min(0).max(100000),
      is_active: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const wilaya = asArray(await db.Wilaya.filter({ code: data.wilaya_code }))[0];
    let company = null;
    if (data.delivery_company_id) {
      company = await db.DeliveryCompany.get(data.delivery_company_id).catch(() => null);
      if (!company || company.store_id !== store.id) throw new Error("شركة التوصيل غير صالحة");
    }

    const payload = {
      store_id: store.id,
      delivery_company_id: company?.id || "",
      delivery_company_name: company?.name || "",
      wilaya_code: data.wilaya_code,
      wilaya_name: wilaya?.name_ar || "",
      delivery_type: data.delivery_type,
      price: round(data.price),
      is_active: data.is_active !== false,
    };

    if (data.id) {
      const existing = await db.DeliveryRate.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("التسعيرة غير موجودة");
      await db.DeliveryRate.update(data.id, payload);
      return { id: data.id };
    }

    const duplicate = asArray(
      await db.DeliveryRate.filter({
        store_id: store.id,
        wilaya_code: payload.wilaya_code,
        delivery_type: payload.delivery_type,
        delivery_company_id: payload.delivery_company_id,
      }),
    )[0];
    if (duplicate) {
      await db.DeliveryRate.update(duplicate.id, payload);
      return { id: duplicate.id };
    }

    const created = await db.DeliveryRate.create(payload);
    return { id: created.id };
  });

export const deleteDeliveryRate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const rate = await db.DeliveryRate.get(data.id).catch(() => null);
    if (!rate || rate.store_id !== store.id) throw new Error("التسعيرة غير موجودة");
    await db.DeliveryRate.delete(rate.id);
    return { id: rate.id };
  });

export const updateOrderDeliveryDetails = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    order_id: z.string().min(1).max(64),
    delivery_company_id: z.string().max(64).optional().nullable(),
    tracking_number: z.string().max(80).optional().nullable(),
  }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "delivery.write");
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب غير موجود في متجرك");

    let company = null;
    if (data.delivery_company_id) {
      company = await db.DeliveryCompany.get(data.delivery_company_id).catch(() => null);
      if (!company || company.store_id !== store.id) throw new Error("شركة التوصيل غير صالحة");
    }

    const patch = {
      delivery_company_id: company?.id || "",
      delivery_company_name: company?.name || "",
      tracking_number: String(data.tracking_number || "").trim(),
    };
    const updated = await db.Order.update(order.id, patch);

    const shipments = asArray(await db.Shipment.filter({ store_id: store.id, order_id: order.id }, { limit: 2 }));
    if (shipments[0]) {
      await db.Shipment.update(shipments[0].id, {
        delivery_company_id: patch.delivery_company_id,
        delivery_company_name: patch.delivery_company_name,
        tracking_number: patch.tracking_number,
      });
    }

    return {
      id: updated.id,
      delivery_company_id: updated.delivery_company_id || "",
      delivery_company_name: updated.delivery_company_name || "",
      tracking_number: updated.tracking_number || "",
    };
  });