/**
 * Atomic, auditable stock ledger for the order lifecycle.
 *
 * The database exposes single-document atomic conditional updates:
 *   updateMany(filter, { $inc: { stock_quantity: -n } })  ->  { updated: 0 | 1 }
 * A filter such as `stock_quantity: { $gte: n }` is evaluated inside the same
 * write, so a decrement either applies completely or not at all, and the
 * returned `updated` count tells us whether we won. There is no multi-document
 * transaction, so multi-line orders use a claim + compensating writes:
 *
 *   1. Claim the order once (stock_deducted: {$ne: true} -> true).
 *   2. Decrement every line with a `$gte` guard; any loss aborts the whole set.
 *   3. On failure, reverse the decrements that already applied and release the claim.
 *   4. Record one InventoryMovement per line, keyed for idempotency.
 *
 * This module is dependency-free so the pure logic can be unit-tested.
 */

const asArray = (value) => (Array.isArray(value) ? value : (value?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const updatedCount = (result) => {
  const value = result?.updated ?? result?.updated_count ?? result?.modified ?? 0;
  return Number(value) || 0;
};

export class StockError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "StockError";
    this.code = "INSUFFICIENT_STOCK";
    Object.assign(this, details);
  }
}

export const inventoryTrackingEnabled = (store) => store?.inventory_tracking_enabled !== false;

/** A single product can opt out of stock tracking even inside a tracking store. */
export const productTracksStock = (product) => product?.track_inventory !== false;

/**
 * Keep only the order lines whose product really tracks stock. Products with
 * tracking off are sold without a balance, so they get no decrement, no
 * movement and no restore.
 */
async function trackedLines(db, order, lines) {
  const ids = [...new Set(lines.map((line) => line.product_id).filter(Boolean))];
  if (!ids.length) return [];
  if (typeof db.Product?.filter !== "function") return lines;
  let rows = [];
  try {
    rows = asArray(await db.Product.filter({ store_id: order.store_id, id: { $in: ids } }, { limit: ids.length }));
  } catch {
    return lines;
  }
  const untracked = new Set(rows.filter((row) => !productTracksStock(row)).map((row) => row.id));
  if (!untracked.size) return lines;
  return lines.filter((line) => !untracked.has(line.product_id));
}

export const deductionKey = (orderId, productId, variantId) =>
  `deduct:${orderId}:${productId}:${variantId || "base"}`;

export const restorationKey = (orderId, productId, variantId) =>
  `restore:${orderId}:${productId}:${variantId || "base"}`;

/** One line per (product, variant) so duplicate rows cannot bypass the guard. */
export function aggregateLines(items) {
  const map = new Map();
  for (const item of asArray(items)) {
    const quantity = round(item?.quantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new StockError("كمية أحد عناصر الطلب غير صالحة", { productId: item?.product_id || "" });
    }
    if (!item?.product_id) throw new StockError("عنصر طلب بلا منتج محدد");
    const variantId = item.variant_id || "";
    const key = `${item.product_id}:${variantId || "base"}`;
    const line = map.get(key) || {
      product_id: item.product_id,
      variant_id: variantId,
      product_name: item.product_name || "",
      variant_label: item.variant_label || "",
      quantity: 0,
    };
    line.quantity += quantity;
    map.set(key, line);
  }
  return [...map.values()];
}

async function currentStock(db, line) {
  try {
    if (line.variant_id) {
      const variant = await db.ProductVariant.get(line.variant_id);
      return round(variant?.stock_quantity);
    }
    const product = await db.Product.get(line.product_id);
    return round(product?.stock_quantity);
  } catch {
    return null;
  }
}

function insufficientError(line, available) {
  const label = [line.product_name || "منتج", line.variant_label].filter(Boolean).join(" — ");
  const availableText = available === null ? "غير كافٍ" : String(available);
  return new StockError(
    `المخزون غير كافٍ لـ «${label}»: المتوفر ${availableText} والمطلوب ${line.quantity}`,
    { productId: line.product_id, variantId: line.variant_id, required: line.quantity, available },
  );
}

/** Reverse a set of applied decrements. Returns true when every reversal landed. */
async function compensate(db, applied) {
  let ok = true;
  for (const entry of applied) {
    try {
      const result = await db[entry.entity].updateMany(
        { id: entry.id, stock_quantity: { $gte: 0 } },
        { $inc: { stock_quantity: entry.quantity } },
      );
      if (updatedCount(result) !== 1) ok = false;
    } catch {
      ok = false;
    }
  }
  return ok;
}

/** Reverse a set of applied restorations without ever going below zero. */
async function unrevert(db, applied) {
  let ok = true;
  for (const entry of applied) {
    try {
      const result = await db[entry.entity].updateMany(
        { id: entry.id, stock_quantity: { $gte: entry.quantity } },
        { $inc: { stock_quantity: -entry.quantity } },
      );
      if (updatedCount(result) !== 1) ok = false;
    } catch {
      ok = false;
    }
  }
  return ok;
}

// The product row holds the aggregate for a variant product. It is derived and
// never used to enforce availability, so it is adjusted best-effort and clamped
// at zero instead of blocking a valid sale.
async function adjustAggregate(db, order, lines) {
  for (const line of lines.filter((item) => item.variant_id)) {
    try {
      const result = await db.Product.updateMany(
        { id: line.product_id, store_id: order.store_id, stock_quantity: { $gte: line.quantity } },
        { $inc: { stock_quantity: -line.quantity } },
      );
      if (updatedCount(result) !== 1) {
        await db.Product.updateMany(
          { id: line.product_id, store_id: order.store_id, stock_quantity: { $lt: line.quantity } },
          { $set: { stock_quantity: 0 } },
        );
      }
    } catch {
      /* derived value: never fails the order */
    }
  }
}

async function recordMovements(db, order, lines, { type, sourceEvent, reason, actorName }) {
  const rows = [];
  for (const line of lines) {
    const after = await currentStock(db, line);
    rows.push({
      store_id: order.store_id,
      product_id: line.product_id,
      variant_id: line.variant_id,
      product_name: line.product_name,
      variant_label: line.variant_label,
      type,
      quantity: line.quantity,
      stock_before: after === null ? null : after + line.quantity,
      stock_after: after,
      reason,
      order_id: order.id,
      order_number: order.order_number || "",
      source_event: sourceEvent,
      idempotency_key:
        type === "restore"
          ? restorationKey(order.id, line.product_id, line.variant_id)
          : deductionKey(order.id, line.product_id, line.variant_id),
      created_by_name: actorName || "",
    });
  }
  if (rows.length) await db.InventoryMovement.bulkCreate(rows);
}

/**
 * Deduct stock for an order exactly once. Safe against concurrent calls for the
 * same order (the claim) and against concurrent orders for the last unit (the
 * guarded decrement).
 */
export async function deductOrderStock({
  db,
  order,
  items,
  actorName = "",
  store,
  reason,
  claimEntity = "Order",
  sourceEvent = "order_confirmed",
}) {
  if (!order?.id || !order?.store_id) throw new StockError("طلب غير صالح");
  if (!inventoryTrackingEnabled(store)) return { applied: false, reason: "tracking_disabled", lines: 0 };

  const lines = await trackedLines(db, order, aggregateLines(items));
  if (!lines.length) return { applied: false, reason: "tracking_disabled", lines: 0 };

  const claim = await db[claimEntity].updateMany(
    { id: order.id, store_id: order.store_id, stock_deducted: { $ne: true } },
    { $set: { stock_deducted: true } },
  );
  if (updatedCount(claim) !== 1) return { applied: false, reason: "already_deducted", lines: 0 };

  const applied = [];
  try {
    for (const line of lines) {
      if (line.variant_id) {
        const result = await db.ProductVariant.updateMany(
          {
            id: line.variant_id,
            store_id: order.store_id,
            product_id: line.product_id,
            stock_quantity: { $gte: line.quantity },
          },
          { $inc: { stock_quantity: -line.quantity } },
        );
        if (updatedCount(result) !== 1) throw insufficientError(line, await currentStock(db, line));
        applied.push({ entity: "ProductVariant", id: line.variant_id, quantity: line.quantity });
      } else {
        const result = await db.Product.updateMany(
          { id: line.product_id, store_id: order.store_id, stock_quantity: { $gte: line.quantity } },
          { $inc: { stock_quantity: -line.quantity } },
        );
        if (updatedCount(result) !== 1) throw insufficientError(line, await currentStock(db, line));
        applied.push({ entity: "Product", id: line.product_id, quantity: line.quantity });
      }
    }

    await recordMovements(db, order, lines, {
      type: "out",
      sourceEvent,
      reason: reason || `تأكيد الطلب ${order.order_number || order.id}`,
      actorName,
    });
  } catch (error) {
    const compensated = await compensate(db, applied);
    if (compensated) {
      await db[claimEntity].updateMany(
        { id: order.id, store_id: order.store_id, stock_deducted: true },
        { $set: { stock_deducted: false } },
      ).catch(() => null);
    }
    error.compensated = compensated;
    throw error;
  }

  await adjustAggregate(db, order, lines);
  return { applied: true, reason: "", lines: lines.length };
}

/**
 * Restore stock for an order that had been deducted, exactly once. The claim
 * moves stock_deducted back to false atomically, so a second cancellation (or a
 * retry) finds nothing to restore.
 */
export async function restoreOrderStock({
  db,
  order,
  items,
  actorName = "",
  store,
  reason,
  claimEntity = "Order",
  sourceEvent = "order_cancelled",
}) {
  if (!order?.id || !order?.store_id) throw new StockError("طلب غير صالح");
  if (!inventoryTrackingEnabled(store)) return { applied: false, reason: "tracking_disabled", lines: 0 };

  const lines = await trackedLines(db, order, aggregateLines(items));
  if (!lines.length) return { applied: false, reason: "tracking_disabled", lines: 0 };

  const claim = await db[claimEntity].updateMany(
    { id: order.id, store_id: order.store_id, stock_deducted: true },
    { $set: { stock_deducted: false } },
  );
  if (updatedCount(claim) !== 1) return { applied: false, reason: "not_deducted", lines: 0 };

  const applied = [];
  try {
    for (const line of lines) {
      if (line.variant_id) {
        const result = await db.ProductVariant.updateMany(
          { id: line.variant_id, store_id: order.store_id, product_id: line.product_id },
          { $inc: { stock_quantity: line.quantity } },
        );
        if (updatedCount(result) !== 1) throw new StockError(`تعذر استرجاع مخزون «${line.product_name}»`);
        applied.push({ entity: "ProductVariant", id: line.variant_id, quantity: line.quantity });
      } else {
        const result = await db.Product.updateMany(
          { id: line.product_id, store_id: order.store_id },
          { $inc: { stock_quantity: line.quantity } },
        );
        if (updatedCount(result) !== 1) throw new StockError(`تعذر استرجاع مخزون «${line.product_name}»`);
        applied.push({ entity: "Product", id: line.product_id, quantity: line.quantity });
      }
    }

    await recordMovements(db, order, lines, {
      type: "restore",
      sourceEvent,
      reason: reason || `استرجاع مخزون الطلب ${order.order_number || order.id}`,
      actorName,
    });
  } catch (error) {
    const reverted = await unrevert(db, applied);
    if (reverted) {
      await db[claimEntity].updateMany(
        { id: order.id, store_id: order.store_id, stock_deducted: false },
        { $set: { stock_deducted: true } },
      ).catch(() => null);
    }
    error.compensated = reverted;
    throw error;
  }

  for (const line of lines.filter((item) => item.variant_id)) {
    try {
      await db.Product.updateMany(
        { id: line.product_id, store_id: order.store_id },
        { $inc: { stock_quantity: line.quantity } },
      );
    } catch {
      /* derived value: never fails the cancellation */
    }
  }

  return { applied: true, reason: "", lines: lines.length };
}

/**
 * Take back the sales counter an order added at creation, exactly once, when the
 * order is cancelled, refused or returned. `sold_count_counted` marks the orders
 * that really incremented the counter, and `sold_count_released` claims the
 * release atomically so a retry cannot subtract twice. The counter is derived
 * (it only ranks the storefront), so it is clamped at zero and never blocks the
 * cancellation itself.
 */
export function salesTotalsByProduct(items) {
  const totals = new Map();
  for (const item of asArray(items)) {
    const quantity = round(item?.quantity);
    if (!item?.product_id || quantity <= 0) continue;
    totals.set(item.product_id, (totals.get(item.product_id) || 0) + quantity);
  }
  return totals;
}

export async function releaseSoldCount({ db, order, items }) {
  if (!order?.id || !order?.store_id) return { applied: false, reason: "invalid_order" };

  const totals = salesTotalsByProduct(items);
  if (!totals.size) return { applied: false, reason: "no_items" };

  const claim = await db.Order.updateMany(
    {
      id: order.id,
      store_id: order.store_id,
      sold_count_counted: true,
      sold_count_released: { $ne: true },
    },
    { $set: { sold_count_released: true } },
  );
  if (updatedCount(claim) !== 1) return { applied: false, reason: "not_counted" };

  for (const [productId, quantity] of totals) {
    try {
      const result = await db.Product.updateMany(
        { id: productId, store_id: order.store_id, sold_count: { $gte: quantity } },
        { $inc: { sold_count: -quantity } },
      );
      if (updatedCount(result) !== 1) {
        await db.Product.updateMany(
          { id: productId, store_id: order.store_id, sold_count: { $lt: quantity } },
          { $set: { sold_count: 0 } },
        );
      }
    } catch {
      /* derived counter: never fails the cancellation */
    }
  }

  return { applied: true, reason: "", lines: totals.size };
}