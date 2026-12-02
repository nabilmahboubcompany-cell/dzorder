const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

export async function pushNotification(db, payload) {
  try {
    await db.Notification.create(payload);
  } catch {
    // Notifications must never break a business operation.
  }
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Creates the finance entries of a delivered order exactly once.
 * Revenue stays "unsettled" while the courier still holds the cash.
 */
export async function syncOrderLedger({ base44, order }) {
  const db = base44.asServiceRole.entities;
  const base = { store_id: order.store_id, order_id: order.id, source: "order_delivered" };

  const revenue = asArray(
    await db.LedgerEntry.filter({ store_id: order.store_id, order_id: order.id, category: "order_revenue" }),
  );
  if (revenue.length === 0) {
    const cod = (order.payment_method || "cod") === "cod";
    await db.LedgerEntry.create({
      ...base,
      direction: "income",
      category: "order_revenue",
      title: `إيراد الطلب ${order.order_number}`,
      amount: round(order.total),
      entry_date: today(),
      payment_method: cod ? "cod" : "cash",
      reference: order.order_number,
      settled: !cod,
      history: [`${new Date().toISOString()} — إنشاء تلقائي عند تسليم الطلب`],
    });
  }

  const cost = round(order.cost_total);
  if (cost > 0) {
    const costs = asArray(
      await db.LedgerEntry.filter({ store_id: order.store_id, order_id: order.id, category: "product_cost" }),
    );
    if (costs.length === 0) {
      await db.LedgerEntry.create({
        ...base,
        direction: "expense",
        category: "product_cost",
        title: `تكلفة منتجات الطلب ${order.order_number}`,
        amount: cost,
        entry_date: today(),
        payment_method: "cash",
        reference: order.order_number,
        settled: true,
        history: [`${new Date().toISOString()} — إنشاء تلقائي عند تسليم الطلب`],
      });
    }
  }
}

/** Marks the revenue of an order as actually received from the courier. */
export async function settleOrderRevenue({ base44, order_id, reference, received_amount }) {
  const db = base44.asServiceRole.entities;
  const entries = asArray(
    await db.LedgerEntry.filter({ order_id, category: "order_revenue" }),
  );
  let settled = 0;
  for (const entry of entries) {
    if (entry.settled) continue;
    // A partial courier payout must never mark the full order revenue as received.
    if (Number(received_amount) < round(entry.amount)) continue;
    await db.LedgerEntry.update(entry.id, {
      settled: true,
      reference: reference || entry.reference || "",
      history: [
        ...asArray(entry.history),
        `${new Date().toISOString()} — تحصيل من شركة التوصيل${reference ? ` (${reference})` : ""}`,
      ],
    });
    settled += 1;
  }
  return settled;
}

/** A delivered order that comes back costs the seller the amount refunded. */
export async function recordOrderRefund({ base44, order }) {
  const db = base44.asServiceRole.entities;
  const existing = asArray(
    await db.LedgerEntry.filter({ store_id: order.store_id, order_id: order.id, category: "refund" }),
  );
  if (existing.length > 0) return null;
  return db.LedgerEntry.create({
    store_id: order.store_id,
    order_id: order.id,
    direction: "expense",
    category: "refund",
    title: `استرجاع مبلغ الطلب ${order.order_number}`,
    amount: round(order.total),
    entry_date: today(),
    payment_method: "cash",
    reference: order.order_number,
    source: "order_delivered",
    settled: true,
    history: [`${new Date().toISOString()} — إنشاء تلقائي بعد إرجاع طلب مسلّم`],
  });
}