import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { decryptCarrierCredentials } from "@/lib/carrier-security.server";
import { applyOrderStatus } from "@/lib/order-status.server";
import { NEXT_STATUSES } from "@/lib/constants";
import { carrierAdapter } from "@/lib/carriers/adapters.server";
import {
  ACTIVE_SHIPMENT_STATES,
  carrierProviderName,
  normalizeCarrierStatus,
} from "@/lib/carriers/providers";

const asArray = (result) => (Array.isArray(result) ? result : result?.items ?? []);
const round = (value) => Math.round(Number(value) || 0);
const nowIso = () => new Date().toISOString();
const STALE_HOURS = 72;

const leanShipment = (shipment) => ({
  id: shipment.id,
  order_id: shipment.order_id,
  order_number: shipment.order_number || "",
  customer_name: shipment.customer_name || "",
  phone: shipment.phone || "",
  wilaya_name: shipment.wilaya_name || "",
  municipality: shipment.municipality || "",
  address: shipment.address || "",
  delivery_type: shipment.delivery_type || "home",
  delivery_fee: round(shipment.delivery_fee),
  shipping_cost: round(shipment.shipping_cost),
  cod_amount: round(shipment.cod_amount),
  tracking_number: shipment.tracking_number || "",
  label_url: shipment.label_url || "",
  carrier_integration_id: shipment.carrier_integration_id || "",
  carrier_provider: shipment.carrier_provider || "",
  carrier_provider_name: shipment.carrier_provider ? carrierProviderName(shipment.carrier_provider) : "",
  carrier_status: shipment.carrier_status || "",
  carrier_status_label: shipment.carrier_status_label || "",
  carrier_error: shipment.carrier_error || "",
  confirmed_at: shipment.confirmed_at || "",
  cancelled_at: shipment.cancelled_at || "",
  cancel_reason: shipment.cancel_reason || "",
  manifest_ref: shipment.manifest_ref || "",
  shipped_date: shipment.shipped_date || "",
  delivered_date: shipment.delivered_date || "",
  last_status_change_at: shipment.last_status_change_at || "",
  status: shipment.status || "pending",
  notes: shipment.notes || "",
  created_date: shipment.created_date,
});

async function loadStoreAccess(base44, user, permissionKey) {
  const access = await resolveStoreAccess(base44, user);
  requirePermission(access, permissionKey);
  if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
  return access;
}

async function activeCarrier(db, storeId, id) {
  const row = await db.CarrierIntegration.get(id).catch(() => null);
  if (!row || row.store_id !== storeId) throw new Error("شركة التوصيل غير موجودة في متجرك");
  if (row.status !== "connected") throw new Error("أعد اختبار اتصال شركة التوصيل أولاً");
  return row;
}

async function orderItemsText(db, storeId, orderId) {
  const items = asArray(await db.OrderItem.filter({ store_id: storeId, order_id: orderId }, { limit: 50 }));
  return items
    .map((item) => `${item.product_name}${item.variant_label ? ` (${item.variant_label})` : ""} ×${round(item.quantity) || 1}`)
    .join(" + ")
    .slice(0, 300);
}

/** Draft first: nothing reaches the courier until the seller confirms. */
export const createShipmentDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      carrier_integration_id: z.string().min(1).max(64),
      delivery_type: z.enum(["home", "office"]).optional(),
      shipping_cost: z.number().min(0).max(1000000).optional(),
      notes: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.write");
    const store = access.store;

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("الطلب غير موجود في متجرك");

    const existing = asArray(await db.Shipment.filter({ store_id: store.id, order_id: order.id }, { limit: 1 }))[0];
    if (existing) throw new Error("يوجد طرد لهذا الطلب مسبقاً");

    const carrier = await activeCarrier(db, store.id, data.carrier_integration_id);
    const cod = (order.payment_method || "cod") === "cod" ? round(order.total) : 0;

    const created = await db.Shipment.create({
      store_id: store.id,
      order_id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name || "",
      phone: order.phone || "",
      wilaya_code: order.wilaya_code || "",
      wilaya_name: order.wilaya_name || "",
      municipality: order.municipality || "",
      address: order.address || "",
      delivery_company_name: carrierProviderName(carrier.provider),
      delivery_type: data.delivery_type || carrier.default_delivery_type || "home",
      delivery_fee: round(order.delivery_fee),
      shipping_cost: round(data.shipping_cost),
      cod_amount: cod,
      status: "draft",
      carrier_integration_id: carrier.id,
      carrier_provider: carrier.provider,
      carrier_status: "draft",
      last_status_change_at: nowIso(),
      notes: data.notes || "",
    });

    return leanShipment(created);
  });

/** Confirm: the parcel is really created at the courier and gets a tracking number. */
export const confirmShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.write");
    const store = access.store;

    const shipment = await db.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.store_id !== store.id) throw new Error("الطرد غير موجود في متجرك");
    if (shipment.tracking_number) throw new Error("الطرد مُرسل مسبقاً وله رقم تتبع");
    if (!["draft", "pending"].includes(shipment.status || "pending")) {
      throw new Error("لا يمكن تأكيد طرد انتهت رحلته");
    }

    const carrier = await activeCarrier(db, store.id, shipment.carrier_integration_id);
    const credentials = await decryptCarrierCredentials(carrier);

    let result;
    try {
      result = await carrierAdapter(carrier.provider).create({
        credentials,
        integration: carrier,
        parcel: {
          order_number: shipment.order_number,
          customer_name: shipment.customer_name,
          phone: shipment.phone,
          address: shipment.address,
          wilaya_name: shipment.wilaya_name,
          wilaya_code: shipment.wilaya_code,
          commune: shipment.municipality,
          delivery_type: shipment.delivery_type,
          cod_amount: shipment.cod_amount,
          product_list: await orderItemsText(db, store.id, shipment.order_id),
          notes: shipment.notes,
        },
      });
    } catch (error) {
      await db.Shipment.update(shipment.id, { carrier_error: error?.message || "فشل إنشاء الطرد" });
      throw error;
    }

    if (!result?.tracking) {
      const message = "الشركة لم تُرجع رقم تتبع؛ تحقق من بيانات الحساب ثم أعد المحاولة";
      await db.Shipment.update(shipment.id, { carrier_error: message });
      throw new Error(message);
    }

    const now = nowIso();
    const updated = await db.Shipment.update(shipment.id, {
      status: "shipped",
      tracking_number: result.tracking,
      label_url: result.label_url || "",
      carrier_status: "created",
      carrier_status_label: "أُنشئ الطرد لدى الشركة",
      carrier_error: "",
      confirmed_at: now,
      shipped_date: shipment.shipped_date || now,
      last_status_change_at: now,
      delivery_company_name: carrierProviderName(carrier.provider),
    });

    // Keep the order and the courier fee in step, without ever blocking the parcel.
    const order = await db.Order.get(shipment.order_id).catch(() => null);
    let orderWarning = "";
    if (order?.store_id === store.id) {
      const patch = { tracking_number: result.tracking };
      if (!order.delivery_company_name) patch.delivery_company_name = carrierProviderName(carrier.provider);
      await db.Order.update(order.id, patch).catch(() => null);
      if ((NEXT_STATUSES[order.status] || []).includes("shipped")) {
        await applyOrderStatus({
          base44,
          user: context.user,
          order_id: order.id,
          status: "shipped",
          note: `طرد ${carrierProviderName(carrier.provider)} — ${result.tracking}`,
          permissionKey: "delivery.write",
        }).catch((error) => {
          orderWarning = error?.message || "";
        });
      }
      if (round(shipment.shipping_cost) > 0) await recordShippingCost(base44, order, shipment);
    }

    return { shipment: leanShipment(updated), order_warning: orderWarning };
  });

/** Books the courier fee as an order expense exactly once, so profit stays true. */
async function recordShippingCost(base44, order, shipment) {
  const db = base44.asServiceRole.entities;
  const existing = asArray(
    await db.LedgerEntry.filter({ store_id: order.store_id, order_id: order.id, category: "delivery_fee" }, { limit: 1 }),
  )[0];
  if (existing) return;
  await db.LedgerEntry.create({
    store_id: order.store_id,
    order_id: order.id,
    direction: "expense",
    category: "delivery_fee",
    title: `تكلفة شحن الطلب ${order.order_number}`,
    amount: round(shipment.shipping_cost),
    entry_date: new Date().toISOString().slice(0, 10),
    payment_method: "cash",
    reference: shipment.tracking_number || order.order_number,
    settled: true,
    history: [`${nowIso()} — تُحتسب تلقائياً عند تأكيد الطرد`],
  });
}

/** Cancel: deletes the parcel at the courier and frees the reserved stock. */
export const cancelShipment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), reason: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.write");
    const store = access.store;

    const shipment = await db.Shipment.get(data.id).catch(() => null);
    if (!shipment || shipment.store_id !== store.id) throw new Error("الطرد غير موجود في متجرك");
    if (shipment.status === "cancelled") return { success: true, already: true };
    if (shipment.status === "delivered") throw new Error("لا يمكن إلغاء طرد تم تسليمه");

    let carrierDeleted = false;
    if (shipment.tracking_number && shipment.carrier_integration_id) {
      const carrier = await db.CarrierIntegration.get(shipment.carrier_integration_id).catch(() => null);
      if (carrier?.status === "connected") {
        const credentials = await decryptCarrierCredentials(carrier);
        await carrierAdapter(carrier.provider).cancel({ credentials, integration: carrier, tracking: shipment.tracking_number });
        carrierDeleted = true;
      }
    }

    const now = nowIso();
    const updated = await db.Shipment.update(shipment.id, {
      status: "cancelled",
      cancelled_at: now,
      cancel_reason: data.reason || "",
      last_status_change_at: now,
      carrier_status: carrierDeleted ? "cancelled" : shipment.carrier_status || "",
      carrier_status_label: carrierDeleted ? "حُذف الطرد لدى الشركة" : "أُلغي محلياً",
      carrier_error: "",
    });

    const order = await db.Order.get(shipment.order_id).catch(() => null);
    let orderWarning = "";
    let stockReleased = false;
    if (order?.store_id === store.id && (NEXT_STATUSES[order.status] || []).includes("cancelled")) {
      try {
        await applyOrderStatus({
          base44,
          user: context.user,
          order_id: order.id,
          status: "cancelled",
          note: data.reason || "إلغاء الطرد",
          permissionKey: "delivery.write",
        });
        stockReleased = true;
      } catch (error) {
        orderWarning = error?.message || "";
      }
    }

    return { success: true, shipment: leanShipment(updated), carrier_deleted: carrierDeleted, stock_released: stockReleased, order_warning: orderWarning };
  });

/** Pulls the live status of every moving parcel and mirrors it on the order. */
export const syncCarrierStatuses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.write");
    const store = access.store;

    const integrations = asArray(
      await db.CarrierIntegration.filter({ store_id: store.id, status: "connected" }, { limit: 20 }),
    );
    if (integrations.length === 0) throw new Error("اربط شركة توصيل واحدة على الأقل أولاً");

    const shipments = asArray(
      await db.Shipment.filter(
        { store_id: store.id, status: { $in: ACTIVE_SHIPMENT_STATES }, tracking_number: { $exists: true } },
        { sort: "last_status_change_at", limit: 25 },
      ),
    ).filter((shipment) => shipment.tracking_number && shipment.carrier_integration_id);

    const byId = new Map(integrations.map((row) => [row.id, row]));
    let updatedCount = 0;
    const failures = [];
    const credentialCache = new Map();

    for (const shipment of shipments) {
      const carrier = byId.get(shipment.carrier_integration_id);
      if (!carrier) continue;
      try {
        if (!credentialCache.has(carrier.id)) {
          credentialCache.set(carrier.id, await decryptCarrierCredentials(carrier));
        }
        const info = await carrierAdapter(carrier.provider).info({
          credentials: credentialCache.get(carrier.id),
          integration: carrier,
          tracking: shipment.tracking_number,
        });
        const canonical = normalizeCarrierStatus(info?.status);
        const patch = {
          carrier_status: String(info?.status || "").slice(0, 120),
          carrier_status_label: String(info?.status || "").slice(0, 120),
          carrier_synced_at: nowIso(),
          carrier_error: "",
        };
        if (info?.label && !shipment.label_url) patch.label_url = info.label;
        if (canonical && canonical !== shipment.status) {
          patch.status = canonical;
          patch.last_status_change_at = nowIso();
          if (canonical === "delivered") patch.delivered_date = nowIso();
          if (["returned", "refused"].includes(canonical)) patch.delivered_date = shipment.delivered_date || "";
          updatedCount += 1;
          await mirrorOrderStatus(base44, context.user, shipment, canonical);
        }
        await db.Shipment.update(shipment.id, patch);
      } catch (error) {
        failures.push({ id: shipment.id, order_number: shipment.order_number, message: error?.message || "فشل الاتصال" });
      }
    }

    await Promise.all(
      integrations.map((carrier) =>
        db.CarrierIntegration.update(carrier.id, {
          last_sync_at: nowIso(),
          last_error: failures.length ? failures[0].message : "",
        }).catch(() => null),
      ),
    );

    return { checked: shipments.length, updated: updatedCount, failures };
  });

async function mirrorOrderStatus(base44, user, shipment, shipmentStatus) {
  const db = base44.asServiceRole.entities;
  const target =
    shipmentStatus === "delivered"
      ? "delivered"
      : shipmentStatus === "returned"
        ? "returned"
        : shipmentStatus === "refused"
          ? "refused"
          : shipmentStatus === "cancelled"
            ? "cancelled"
            : "shipped";
  const order = await db.Order.get(shipment.order_id).catch(() => null);
  if (!order || order.status === target) return;
  if (!(NEXT_STATUSES[order.status] || []).includes(target)) return;
  await applyOrderStatus({
    base44,
    user,
    order_id: order.id,
    status: target,
    note: `تحديث تلقائي من شركة التوصيل — ${shipment.tracking_number || ""}`,
    permissionKey: "delivery.write",
  }).catch(() => null);
}

/** Every parcel whose courier status has not moved for 72 hours. */
export const getStaleShipments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.read");
    const store = access.store;

    const rows = asArray(
      await db.Shipment.filter(
        { store_id: store.id, status: { $in: ACTIVE_SHIPMENT_STATES } },
        { sort: "last_status_change_at", limit: 200 },
      ),
    );

    const limit = Date.now() - STALE_HOURS * 3600 * 1000;
    const stale = rows
      .map((shipment) => {
        const last = new Date(shipment.last_status_change_at || shipment.shipped_date || shipment.created_date).getTime();
        const hours = Number.isFinite(last) ? Math.floor((Date.now() - last) / 3600000) : STALE_HOURS;
        return { shipment, last, hours };
      })
      .filter((row) => row.last < limit)
      .sort((a, b) => b.hours - a.hours)
      .map(({ shipment, hours }) => ({
        ...leanShipment(shipment),
        hours_stale: hours,
        reason: !shipment.carrier_integration_id
          ? "طرد مسجّل يدوياً بلا ربط شركة، فلا تحديث تلقائي لحالته"
          : !shipment.tracking_number
            ? "لم يُؤكد الطرد عند الشركة بعد، فلا يوجد رقم تتبع"
            : `لا تغيير في حالة الشركة منذ ${Math.floor(hours / 24)} يوم — تواصل مع الشركة أو أعد المزامنة`,
      }));

    return { stale, threshold_hours: STALE_HOURS };
  });

/** One-click manifest for the selected parcels, with a printable table and CSV. */
export const getShipmentManifest = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.read");
    const store = access.store;

    const rows = asArray(
      await db.Shipment.filter({ store_id: store.id, id: { $in: data.ids } }, { limit: data.ids.length }),
    );
    const stamp = new Date();
    const manifestRef = `MAN-${stamp.toISOString().slice(0, 10).replace(/-/g, "")}-${String(stamp.getTime()).slice(-4)}`;

    const lines = rows.map((shipment, index) => ({
      index: index + 1,
      id: shipment.id,
      order_number: shipment.order_number || "",
      customer_name: shipment.customer_name || "",
      phone: shipment.phone || "",
      wilaya_name: shipment.wilaya_name || "",
      municipality: shipment.municipality || "",
      tracking_number: shipment.tracking_number || "",
      carrier: shipment.carrier_provider ? carrierProviderName(shipment.carrier_provider) : shipment.delivery_company_name || "",
      delivery_type: shipment.delivery_type || "home",
      cod_amount: round(shipment.cod_amount),
      status: shipment.status || "pending",
    }));

    await Promise.all(
      rows.map((shipment) => db.Shipment.update(shipment.id, { manifest_ref: manifestRef }).catch(() => null)),
    );

    return {
      manifest_ref: manifestRef,
      created_at: nowIso(),
      store: { name: store.name, phone: store.phone || "", address: store.address || "" },
      lines,
      totals: {
        parcels: lines.length,
        cod: lines.reduce((sum, line) => sum + line.cod_amount, 0),
        office: lines.filter((line) => line.delivery_type === "office").length,
      },
    };
  });

/** Orders that are ready to ship and do not have a parcel yet. */
export const getShippingQueue = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStoreAccess(base44, context.user, "delivery.read");
    const store = access.store;

    const [orderPage, shipmentPage, carrierPage] = await Promise.all([
      db.Order.filter({ store_id: store.id, status: { $in: ["confirmed", "preparing"] } }, { sort: "-created_date", limit: 80 }),
      db.Shipment.filter({ store_id: store.id }, { limit: 200 }),
      db.CarrierIntegration.filter({ store_id: store.id, status: "connected" }, { limit: 20 }),
    ]);
    const shipped = new Set(asArray(shipmentPage).map((shipment) => shipment.order_id));

    return {
      carriers: asArray(carrierPage)
        .filter((carrier) => carrier.is_active !== false)
        .map((carrier) => ({
          id: carrier.id,
          provider: carrier.provider,
          name: carrierProviderName(carrier.provider),
          default_delivery_type: carrier.default_delivery_type || "home",
        })),
      orders: asArray(orderPage)
        .filter((order) => !shipped.has(order.id))
        .map((order) => ({
          id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name || "",
          phone: order.phone || "",
          wilaya_name: order.wilaya_name || "",
          municipality: order.municipality || "",
          total: round(order.total),
          delivery_fee: round(order.delivery_fee),
          payment_method: order.payment_method || "cod",
        })),
      can_read_finance: hasPermission(access, "finance.read"),
    };
  });