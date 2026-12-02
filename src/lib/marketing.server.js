// Server-only helpers: audience building and automation queueing.
// Imported by server functions and by the order lifecycle hooks, never by UI.

import { digits, renderMessage } from "@/lib/marketing";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Resolves a campaign audience into a de-duplicated list of customers.
 * Orders are read once and grouped by phone so a repeat buyer is messaged once.
 */
export async function buildAudience(db, store, audience, wilayaCode) {
  if (audience === "abandoned") {
    const carts = asArray(
      await db.AbandonedCart.filter({ store_id: store.id, status: "open" }, { limit: 500 }),
    );
    return carts
      .map((cart) => ({
        name: cart.customer_name || "",
        phone: cart.phone || "",
        wilaya_code: cart.wilaya_code || "",
      }))
      .filter((row) => digits(row.phone).length >= 8);
  }

  const orders = asArray(
    await db.Order.filter({ store_id: store.id }, { sort: "-created_date", limit: 1000 }),
  );

  const byPhone = new Map();
  for (const order of orders) {
    const phone = digits(order.phone);
    if (phone.length < 8) continue;
    const current = byPhone.get(phone);
    const delivered = order.status === "delivered";
    if (!current) {
      byPhone.set(phone, {
        name: order.customer_name || "",
        phone: order.phone,
        wilaya_code: order.wilaya_code || "",
        delivered,
        last: order.created_date || "",
      });
      continue;
    }
    current.delivered = current.delivered || delivered;
    if ((order.created_date || "") > current.last) {
      current.last = order.created_date || "";
      current.name = order.customer_name || current.name;
    }
  }

  let rows = [...byPhone.values()];
  if (audience === "delivered") rows = rows.filter((row) => row.delivered);
  if (audience === "inactive") {
    const cutoff = Date.now() - 30 * DAY_MS;
    rows = rows.filter((row) => !row.last || new Date(row.last).getTime() < cutoff);
  }
  if (audience === "wilaya" && wilayaCode) {
    rows = rows.filter((row) => String(row.wilaya_code) === String(wilayaCode));
  }

  return rows.map(({ name, phone, wilaya_code }) => ({ name, phone, wilaya_code }));
}

/**
 * Turns every active automation rule for this trigger into a queued message.
 * Never throws: a marketing side effect must not break order creation.
 */
export async function enqueueAutomationMessages(db, { store_id, trigger, order }) {
  try {
    if (!store_id) return 0;
    const rules = asArray(await db.AutomationRule.filter({ store_id, trigger, is_active: true }));
    if (!rules.length) return 0;

    const store = await db.Store.get(store_id).catch(() => null);
    const now = Date.now();
    const rows = rules
      .map((rule) => {
        const delay = Math.max(0, Number(rule.delay_hours) || 0) * 60 * 60 * 1000;
        return {
          store_id,
          rule_id: rule.id,
          rule_name: rule.name || "",
          source: "automation",
          customer_name: order?.customer_name || "",
          phone: order?.phone || "",
          channel: rule.channel || "whatsapp",
          body: renderMessage(rule.body || "", {
            name: order?.customer_name || "",
            store: store?.name || "",
            order: order?.order_number || "",
            total: order?.total ? `${round(order.total)} دج` : "",
          }),
          status: "pending",
          scheduled_at: new Date(now + delay).toISOString(),
          order_id: order?.id || "",
          order_number: order?.order_number || "",
          converted: false,
        };
      })
      .filter((row) => digits(row.phone).length >= 8 && row.body);

    if (!rows.length) return 0;
    await db.CampaignRecipient.bulkCreate(rows);
    return rows.length;
  } catch {
    return 0;
  }
}

/**
 * Marks the most recent sent message to this phone as the source of the order.
 * Best effort only: attribution never blocks or fails an order.
 */
export async function attributeCampaignOrder(db, { store_id, phone, order }) {
  try {
    const target = digits(phone);
    if (target.length < 8) return;
    const rows = asArray(
      await db.CampaignRecipient.filter(
        { store_id, status: "sent", converted: false },
        { sort: "-sent_at", limit: 100 },
      ),
    );
    const match = rows.find((row) => digits(row.phone) === target);
    if (!match) return;
    await db.CampaignRecipient.update(match.id, {
      converted: true,
      order_id: order?.id || "",
      order_number: order?.order_number || "",
    });
  } catch {
    /* ignore attribution errors */
  }
}