import { NEXT_STATUSES } from "@/lib/constants";
import { pushNotification, recordOrderRefund, syncOrderLedger } from "@/lib/ledger.server";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { validateOrderStock } from "@/lib/order-stock.js";
import { notifyStockCrossings } from "@/lib/stock-alerts.server";
import {
  deductOrderStock,
  inventoryTrackingEnabled,
  releaseSoldCount,
  restoreOrderStock,
} from "@/lib/inventory-ledger.server";
import { enqueueAutomationMessages } from "@/lib/marketing.server";
import { sendOrderPurchaseEvent } from "@/lib/capi.server";
import { emitOrderStatusWebhook } from "@/lib/webhook.server";
import {
  CONFIRMATION_TRANSITIONS,
  DELIVERY_TRANSITIONS,
  currentTracks,
  legacyStatusFor,
  tracksFromLegacy,
} from "@/lib/order-tracks";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function loadOrderForWrite(base44, user, order_id, permissionKey) {
  const db = base44.asServiceRole.entities;
  const order = await db.Order.get(order_id).catch(() => null);
  if (!order) throw new Error("الطلب غير موجود");

  if (user.role !== "admin") {
    const access = await resolveStoreAccess(base44, user);
    if (!access.store || access.store.id !== order.store_id) throw new Error("غير مصرح لك بهذا الطلب");
    requirePermission(access, permissionKey);
  }
  return { db, order };
}

/**
 * Single place where an order change is committed: stock movement, ledger,
 * history, shipment sync and notifications. `status` is the derived legacy
 * status so every existing screen keeps working unchanged.
 */
async function commitOrderChange({
  base44,
  db,
  order,
  status,
  patch = {},
  note = "",
  user,
  confirmStock = false,
  track = "status",
  fromValue = "",
  toValue = "",
}) {
  const store = await db.Store.get(order.store_id).catch(() => null);
  const tracking = inventoryTrackingEnabled(store);
  const items = asArray(await db.OrderItem.filter({ store_id: order.store_id, order_id: order.id }));
  if (tracking && confirmStock && !order.stock_deducted && items.length) {
    const productIds = [...new Set(items.map((item) => item.product_id).filter(Boolean))];
    const variantIds = [...new Set(items.map((item) => item.variant_id).filter(Boolean))];
    const [products, variants] = await Promise.all([
      db.Product.filter({ store_id: order.store_id, id: { $in: productIds } }, { limit: productIds.length || 1 }),
      variantIds.length
        ? db.ProductVariant.filter({ store_id: order.store_id, id: { $in: variantIds } }, { limit: variantIds.length })
        : Promise.resolve([]),
    ]);
    validateOrderStock({ items, products, variants, storeId: order.store_id });
  }

  const now = new Date().toISOString();
  const updates = { status, ...patch, last_status_change_at: now };

  if (confirmStock && !order.confirmed_at) updates.confirmed_at = now;
  if (["shipped", "in_transit"].includes(status) && !order.shipped_at) updates.shipped_at = now;
  if (status === "delivered") updates.delivered_at = now;
  if (["cancelled", "refused", "returned"].includes(status)) updates.cancelled_reason = note || "";

  // Deduct stock once per order: the ledger claims the order atomically and
  // guards every decrement, so two confirmations cannot sell the same unit.
  if (confirmStock && items.length) {
    await deductOrderStock({
      db,
      order,
      items,
      store,
      actorName: user.full_name || user.email || "",
      reason: `تأكيد الطلب ${order.order_number}`,
    });
    // تنبيه عند وصول أي صنف إلى حده الأدنى بسبب هذا الطلب.
    await notifyStockCrossings({ db, store, lines: items });
  }

  // Restore stock once when an order that reserved stock is cancelled/refused/returned.
  if (["cancelled", "refused", "returned"].includes(status)) {
    await restoreOrderStock({
      db,
      order,
      items,
      store,
      actorName: user.full_name || user.email || "",
      reason: `استرجاع مخزون الطلب ${order.order_number}`,
    });
    // The sales counter that feeds «الأكثر مبيعاً» is taken back with the stock.
    await releaseSoldCount({ db, order, items });
  }

  const updated = await db.Order.update(order.id, updates);

  // The Purchase conversion is sent once, at confirmation only, and the dedup
  // key stops a re-confirmation from counting the same sale twice.
  if (updated.confirmation_status === "confirmed" && order.confirmation_status !== "confirmed") {
    await sendOrderPurchaseEvent({ base44, order: updated }).catch(() => null);
  }

  if (status === "delivered") {
    await syncOrderLedger({ base44, order: updated });
    await pushNotification(db, {
      store_id: order.store_id,
      type: "order",
      title: "تم تسليم طلب",
      message: `الطلب ${order.order_number} — ${order.customer_name} — ${round(order.total)} دج`,
      link: `/orders/${order.id}`,
    });
    await enqueueAutomationMessages(db, { store_id: order.store_id, trigger: "order_delivered", order: updated });
  }
  if (["returned", "refused"].includes(status) && order.status === "delivered") {
    await recordOrderRefund({ base44, order: updated });
  }

  await db.OrderStatusHistory.create({
    store_id: order.store_id,
    order_id: order.id,
    track,
    from_status: order.status,
    to_status: status,
    from_value: fromValue || order.status || "",
    to_value: toValue || status || "",
    note: note || "",
    changed_by: user.full_name || user.email || "",
  });

  // Outbound webhooks follow the same transition table as the history log.
  await emitOrderStatusWebhook({ base44, store, order: updated, status }).catch(() => null);

  // Keep a shipment record in sync for delivery tracking.
  if (order.delivery_company_id || ["shipped", "in_transit", "delivered"].includes(status)) {
    const shipments = asArray(await db.Shipment.filter({ order_id: order.id }));
    const shipment = shipments[0];
    if (shipment) {
      const patchShipment = { status: status === "delivered" ? "delivered" : shipment.status };
      if (status === "delivered") {
        patchShipment.delivered_date = now;
        patchShipment.collected_amount = (order.payment_method || "cod") === "cod" ? round(order.total) : 0;
        patchShipment.status = "delivered";
      }
      if (["shipped", "in_transit"].includes(status)) {
        patchShipment.shipped_date = shipment.shipped_date || now;
        patchShipment.status = "shipped";
      }
      if (["returned", "refused"].includes(status)) patchShipment.status = "returned";
      await db.Shipment.update(shipment.id, patchShipment);
    } else if (["shipped", "in_transit", "delivered"].includes(status)) {
      await db.Shipment.create({
        store_id: order.store_id,
        order_id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name || "",
        phone: order.phone || "",
        wilaya_code: order.wilaya_code || "",
        wilaya_name: order.wilaya_name || "",
        municipality: order.municipality || "",
        address: order.address || "",
        delivery_company_id: order.delivery_company_id || "",
        delivery_company_name: order.delivery_company_name || "",
        delivery_type: "home",
        delivery_fee: round(order.delivery_fee),
        tracking_number: order.tracking_number || "",
        shipped_date: now,
        cod_amount: (order.payment_method || "cod") === "cod" ? round(order.total) : 0,
        collected_amount: status === "delivered" && (order.payment_method || "cod") === "cod" ? round(order.total) : 0,
        status: status === "delivered" ? "delivered" : "shipped",
      });
    }
  }

  return updated;
}

/** Legacy single-status flow, kept for every existing screen and automation. */
export async function applyOrderStatus({ base44, user, order_id, status, note = "", permissionKey = "orders.write" }) {
  const { db, order } = await loadOrderForWrite(base44, user, order_id, permissionKey);

  if (order.status === status) return order;

  const allowed = NEXT_STATUSES[order.status] ?? [];
  if (!allowed.includes(status)) {
    throw new Error("لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية");
  }

  // An order already confirmed keeps its confirmation when only the delivery
  // leg is cancelled: the two tracks never overwrite each other.
  const tracks =
    ["cancelled", "refused"].includes(status) && order.confirmed_at
      ? { confirmation_status: "confirmed", delivery_status: "cancelled" }
      : tracksFromLegacy(status);
  return commitOrderChange({
    base44,
    db,
    order,
    status,
    patch: tracks,
    note,
    user,
    confirmStock: tracks.confirmation_status === "confirmed",
    track: "status",
    fromValue: order.status,
    toValue: status,
  });
}

/**
 * Move one of the two independent tracks (confirmation | delivery).
 * The other track is never touched, and the legacy status is recomputed.
 */
export async function applyOrderTrack({
  base44,
  user,
  order_id,
  track,
  value,
  note = "",
  permissionKey = "orders.write",
}) {
  const { db, order } = await loadOrderForWrite(base44, user, order_id, permissionKey);
  const tracks = currentTracks(order);
  const key = track === "delivery" ? "delivery_status" : "confirmation_status";
  const current = tracks[key];
  if (current === value) return order;

  const table = track === "delivery" ? DELIVERY_TRANSITIONS : CONFIRMATION_TRANSITIONS;
  const allowed = table[current] ?? [];
  if (!allowed.includes(value)) {
    throw new Error("لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية");
  }

  const next = { ...tracks, [key]: value };
  const status = legacyStatusFor(next.confirmation_status, next.delivery_status);

  return commitOrderChange({
    base44,
    db,
    order,
    status,
    patch: next,
    note,
    user,
    confirmStock: next.confirmation_status === "confirmed" && tracks.confirmation_status !== "confirmed",
    track: track === "delivery" ? "delivery" : "confirmation",
    fromValue: current,
    toValue: value,
  });
}