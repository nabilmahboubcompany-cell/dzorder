// منفّذ الأتمتة المجدول: يبني الرسائل الفائتة، ثم يرسل المستحق منها عبر
// Webhook المتجر إن كان مربوطاً، ويسجّل كل عملية تشغيل في AutomationRun.
// يعمل من مسار الخادم /api/automation-run (سير عمل مجدول) أو يدوياً من اللوحة.
import { processDueWebhookDeliveries } from "@/lib/webhook.server";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import { digits, renderMessage } from "@/lib/marketing";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const CATCHUP_WINDOW = 3 * DAY;
const QUEUE_CAP = 100;
const DISPATCH_CAP = 150;
const OPEN_STATUSES = ["new", "pending", "confirmed"];

const nowIso = (ms) => new Date(ms).toISOString();

async function resolveStoreIds(db) {
  const [rulePage, pendingPage] = await Promise.all([
    db.AutomationRule.filter({ is_active: true }, { limit: 500 }),
    db.CampaignRecipient.filter({ source: "automation", status: "pending" }, { limit: 500 }),
  ]);
  const ids = new Set();
  asArray(rulePage).forEach((rule) => rule.store_id && ids.add(rule.store_id));
  asArray(pendingPage).forEach((row) => row.store_id && ids.add(row.store_id));
  return [...ids];
}

const buildBody = (rule, store, { name, order, total }) =>
  renderMessage(rule.body || "", {
    name: name || "",
    store: store?.name || "",
    order: order || "",
    total: total ? `${round(total)} دج` : "",
  });

function collectCandidates({ rules, store, keys, orders, delivered, carts, now }) {
  const rows = [];

  const queue = (rule, payload, key) => {
    if (rows.length >= QUEUE_CAP || keys.has(key)) return;
    const body = buildBody(rule, store, payload);
    if (!body || digits(payload.phone).length < 8) return;
    keys.add(key);
    rows.push({
      store_id: store.id,
      rule_id: rule.id,
      rule_name: rule.name || "",
      source: "automation",
      customer_name: payload.name || "",
      phone: payload.phone || "",
      channel: rule.channel || "whatsapp",
      body,
      status: "pending",
      scheduled_at: nowIso(payload.at),
      order_id: payload.order_id || "",
      order_number: payload.order_number || "",
      converted: false,
    });
  };

  for (const rule of rules) {
    const delay = Math.max(0, round(rule.delay_hours)) * HOUR;

    if (rule.trigger === "order_created") {
      for (const order of orders) {
        if (!OPEN_STATUSES.includes(order.status)) continue;
        const created = new Date(order.created_date || 0).getTime();
        if (!created) continue;
        queue(
          rule,
          {
            name: order.customer_name,
            phone: order.phone,
            order: order.order_number,
            order_id: order.id,
            order_number: order.order_number || "",
            total: order.total,
            at: Math.max(created + delay, now),
          },
          `${rule.id}|${order.id}`,
        );
      }
    }

    if (rule.trigger === "order_delivered") {
      for (const order of delivered) {
        const stamp = new Date(order.delivered_at || order.updated_date || order.created_date || 0).getTime();
        if (!stamp) continue;
        queue(
          rule,
          {
            name: order.customer_name,
            phone: order.phone,
            order: order.order_number,
            order_id: order.id,
            order_number: order.order_number || "",
            total: order.total,
            at: Math.max(stamp + delay, now),
          },
          `${rule.id}|${order.id}`,
        );
      }
    }

    if (rule.trigger === "cart_abandoned") {
      for (const cart of carts) {
        const stamp = new Date(cart.last_activity || cart.updated_date || 0).getTime();
        if (!stamp) continue;
        const phone = digits(cart.phone);
        queue(
          rule,
          {
            name: cart.customer_name,
            phone: cart.phone,
            order: "",
            order_id: "",
            order_number: "",
            total: cart.subtotal,
            at: Math.max(stamp + delay, now),
          },
          `${rule.id}|${phone}`,
        );
      }
    }
  }

  return rows;
}

async function dispatchDue({ db, base44, store, rules, blocked, now }) {
  const pending = asArray(
    await db.CampaignRecipient.filter(
      { store_id: store.id, source: "automation", status: "pending" },
      { sort: "scheduled_at", limit: 300 },
    ),
  );
  const due = pending.filter((row) => !row.scheduled_at || new Date(row.scheduled_at).getTime() <= now).slice(0, DISPATCH_CAP);
  if (!due.length) return { dispatched: 0, ready: 0, skipped: 0, deferred: 0 };

  const ruleMap = new Map(rules.map((rule) => [rule.id, rule]));
  let autoSend = false;
  if (store.order_webhook_url) {
    try {
      await assertPlanFeature(db, store.id, "webhooks");
      autoSend = true;
    } catch {
      autoSend = false;
    }
  }

  let ready = 0;
  let skipped = 0;
  let deferred = 0;
  const deliveries = [];

  for (const row of due) {
    const rule = ruleMap.get(row.rule_id);
    if (!rule || rule.is_active === false || blocked.has(digits(row.phone))) {
      await db.CampaignRecipient.update(row.id, { status: "skipped" });
      skipped += 1;
      continue;
    }

    if (!autoSend) {
      ready += 1;
      continue;
    }

    const idempotencyKey = `automation.message:${row.id}`;
    const existing = asArray(
      await db.WebhookDelivery.filter({ store_id: store.id, idempotency_key: idempotencyKey }, { limit: 1 }),
    )[0];

    if (existing) {
      if (existing.status === "delivered") {
        await db.CampaignRecipient.update(row.id, { status: "sent", sent_at: existing.delivered_at || nowIso(now) });
      } else {
        deferred += 1;
      }
      continue;
    }

    const payload = JSON.stringify({
      event: "automation.message",
      store: { id: store.id, name: store.name, slug: store.slug },
      message: {
        id: row.id,
        rule_id: row.rule_id,
        rule_name: row.rule_name || "",
        channel: row.channel || "whatsapp",
        customer_name: row.customer_name || "",
        phone: row.phone,
        body: row.body,
        order_id: row.order_id || "",
        order_number: row.order_number || "",
      },
    });

    const delivery = await db.WebhookDelivery.create({
      store_id: store.id,
      event: "automation.message",
      endpoint_url: store.order_webhook_url,
      payload,
      idempotency_key: idempotencyKey,
      status: "pending",
      attempt_count: 0,
      max_attempts: 3,
      next_attempt_at: nowIso(now),
    });
    deliveries.push({ recipient: row, deliveryId: delivery.id });
  }

  if (deliveries.length) {
    await processDueWebhookDeliveries({ base44, storeId: store.id, limit: 25 }).catch(() => []);
  }

  let dispatched = 0;
  const sentByRule = new Map();
  for (const item of deliveries) {
    const delivery = await db.WebhookDelivery.get(item.deliveryId).catch(() => null);
    if (delivery?.status === "delivered") {
      await db.CampaignRecipient.update(item.recipient.id, {
        status: "sent",
        sent_at: delivery.delivered_at || nowIso(now),
      });
      dispatched += 1;
      sentByRule.set(item.recipient.rule_id, (sentByRule.get(item.recipient.rule_id) || 0) + 1);
    } else {
      deferred += 1;
    }
  }

  for (const [ruleId, count] of sentByRule) {
    const rule = ruleMap.get(ruleId);
    if (!rule) continue;
    await db.AutomationRule.update(ruleId, { sent_count: round(rule.sent_count) + count });
  }

  return { dispatched, ready, skipped, deferred };
}

async function runStore({ db, base44, storeId, source, now }) {
  const started = now;
  const store = await db.Store.get(storeId).catch(() => null);
  if (!store) {
    await db.AutomationRun.create({
      store_id: storeId,
      source,
      started_at: nowIso(started),
      finished_at: nowIso(Date.now()),
      duration_ms: 0,
      status: "error",
      error: "المتجر غير موجود",
    });
    return { store_id: storeId, queued: 0, dispatched: 0, ready: 0, skipped: 0, deferred: 0 };
  }

  const [rulePage, existingPage, blockedPage] = await Promise.all([
    db.AutomationRule.filter({ store_id: storeId, is_active: true }, { limit: 50 }),
    db.CampaignRecipient.filter({ store_id: storeId, source: "automation" }, { sort: "-created_date", limit: 1000 }),
    db.BlockedCustomer.filter({ store_id: storeId }, { limit: 500 }),
  ]);

  const rules = asArray(rulePage);
  const keys = new Set(
    asArray(existingPage).map((row) => `${row.rule_id}|${row.order_id || digits(row.phone)}`),
  );
  const blocked = new Set(asArray(blockedPage).map((row) => digits(row.phone)));

  let queued = 0;
  if (!store.is_suspended && rules.length) {
    const since = new Date(now - CATCHUP_WINDOW).toISOString();
    const [orderPage, deliveredPage, cartPage] = await Promise.all([
      db.Order.filter({ store_id: storeId, created_date: { $gte: since } }, { sort: "-created_date", limit: 300 }),
      db.Order.filter({ store_id: storeId, status: "delivered" }, { sort: "-updated_date", limit: 200 }),
      db.AbandonedCart.filter({ store_id: storeId, status: "open" }, { sort: "-last_activity", limit: 200 }),
    ]);

    const orders = asArray(orderPage);
    const delivered = asArray(deliveredPage).filter((order) => {
      const stamp = new Date(order.delivered_at || order.updated_date || order.created_date || 0).getTime();
      return stamp && stamp >= now - CATCHUP_WINDOW;
    });
    const carts = asArray(cartPage).filter((cart) => {
      const stamp = new Date(cart.last_activity || cart.updated_date || 0).getTime();
      return stamp && stamp <= now - HOUR;
    });

    const candidates = collectCandidates({ rules, store, keys, orders, delivered, carts, now });
    if (candidates.length) {
      await db.CampaignRecipient.bulkCreate(candidates);
      queued = candidates.length;
    }
  }

  const outcome = store.is_suspended
    ? { dispatched: 0, ready: 0, skipped: 0, deferred: 0 }
    : await dispatchDue({ db, base44, store, rules, blocked, now });

  const finished = Date.now();
  const status = outcome.deferred > 0 ? "partial" : "success";
  await db.AutomationRun.create({
    store_id: storeId,
    source,
    started_at: nowIso(started),
    finished_at: nowIso(finished),
    duration_ms: finished - started,
    queued,
    dispatched: outcome.dispatched,
    ready: outcome.ready,
    skipped: outcome.skipped,
    deferred: outcome.deferred,
    status,
    description: store.is_suspended ? "المتجر موقوف — لم يُنفّذ أي إرسال" : "",
  });

  return {
    store_id: storeId,
    queued,
    dispatched: outcome.dispatched,
    ready: outcome.ready,
    skipped: outcome.skipped,
    deferred: outcome.deferred,
  };
}

export async function runAutomationEngine({ base44, storeId = "", source = "scheduled", now = Date.now() }) {
  const db = base44.asServiceRole.entities;
  const storeIds = storeId ? [storeId] : await resolveStoreIds(db);
  const results = [];

  for (const id of storeIds) {
    try {
      results.push(await runStore({ db, base44, storeId: id, source, now }));
    } catch (error) {
      await db.AutomationRun.create({
        store_id: id,
        source,
        started_at: nowIso(now),
        finished_at: nowIso(Date.now()),
        duration_ms: Date.now() - now,
        status: "error",
        error: String(error?.message || error).slice(0, 400),
      }).catch(() => null);
      results.push({ store_id: id, error: true, queued: 0, dispatched: 0, ready: 0, skipped: 0, deferred: 0 });
    }
  }

  const total = (key) => results.reduce((sum, row) => sum + round(row[key]), 0);
  return {
    stores: storeIds.length,
    queued: total("queued"),
    dispatched: total("dispatched"),
    ready: total("ready"),
    skipped: total("skipped"),
    deferred: total("deferred"),
    results,
  };
}