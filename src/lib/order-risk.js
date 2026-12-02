import { normalizePhone } from "@/lib/constants";

/** Orders that no longer represent a live commitment of the customer. */
const DEAD_STATUSES = ["cancelled", "refused", "returned"];

export const isLiveOrder = (order) => !DEAD_STATUSES.includes(order?.status);

function productSets(items) {
  const map = {};
  for (const item of items) {
    if (!item?.product_id || !item?.order_id) continue;
    (map[item.order_id] ||= new Set()).add(item.product_id);
  }
  return map;
}

/**
 * Risk flags shown inside the confirmation queue before anyone calls the customer:
 *  - blocked:   the phone was blocked for this store earlier.
 *  - duplicate: another live order for the same phone already contains one of
 *               these products, so the customer may have submitted twice.
 *
 * Pure function: the server function only gathers the rows.
 */
export function buildOrderRisk({ queue = [], orders = [], items = [], blocked = [] } = {}) {
  const blockedByPhone = {};
  for (const row of blocked) {
    const key = normalizePhone(row?.phone);
    if (key) blockedByPhone[key] = { reason: row.reason || "", customer_name: row.customer_name || "" };
  }

  const products = productSets(items);
  const byPhone = {};
  for (const order of orders.filter(isLiveOrder)) {
    const key = normalizePhone(order.phone);
    if (!key) continue;
    (byPhone[key] ||= []).push(order);
  }

  const result = {};
  for (const order of queue) {
    const key = normalizePhone(order.phone);
    const mine = products[order.id] ?? new Set();
    const twin = mine.size
      ? (byPhone[key] || []).find(
          (other) => other.id !== order.id && [...(products[other.id] || [])].some((id) => mine.has(id)),
        )
      : undefined;

    result[order.id] = {
      blocked: blockedByPhone[key] || null,
      duplicate: twin
        ? {
            id: twin.id,
            order_number: twin.order_number || "",
            status: twin.status || "",
            created_date: twin.created_date || "",
          }
        : null,
    };
  }
  return result;
}