import { DEFAULT_WEBHOOK_EVENTS, WEBHOOK_MAX_ATTEMPTS, nextWebhookAttempt, validateWebhookUrl } from "@/lib/webhook-retry.js";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import { logIntegration } from "@/lib/integration-log.server";

const asArray = (result) => (Array.isArray(result) ? result : result?.items ?? []);
const nowIso = () => new Date().toISOString();

export const signPayload = async (secret, payload) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

export async function attemptWebhookDelivery({ db, delivery, secret = "", event = "" }) {
  const attemptCount = Number(delivery.attempt_count || 0) + 1;
  const timestamp = nowIso();
  const startedAt = Date.now();
  let responseStatus = 0;
  let responseExcerpt = "";
  let errorMessage = "";

  try {
    const url = validateWebhookUrl(delivery.endpoint_url);
    if (!url) {
      responseStatus = 400;
      errorMessage = "رابط Webhook غير صالح أو غير آمن؛ يجب استخدام HTTPS وعنوان عام";
    } else {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-dzorder-event": delivery.event,
            "x-dzorder-delivery": delivery.idempotency_key,
            ...(secret ? { "x-dzorder-signature": `sha256=${await signPayload(secret, delivery.payload)}` } : {}),
          },
          body: delivery.payload,
          signal: controller.signal,
        });
        responseStatus = response.status;
        responseExcerpt = (await response.text().catch(() => "")).slice(0, 500);
        if (!response.ok) errorMessage = `HTTP ${response.status}`;
      } finally {
        clearTimeout(timeout);
      }
    }
  } catch (error) {
    errorMessage =
      error?.name === "AbortError" ? "انتهت مهلة الاتصال (8 ثوانٍ)" : String(error?.message || "Network error").slice(0, 300);
  }

  const durationMs = Date.now() - startedAt;
  const next = nextWebhookAttempt({
    attemptCount,
    maxAttempts: Number(delivery.max_attempts || WEBHOOK_MAX_ATTEMPTS),
    responseStatus,
  });
  const attempts = [
    ...(Array.isArray(delivery.attempts) ? delivery.attempts : []),
    { at: timestamp, http: responseStatus, status: next.status, error: next.status === "delivered" ? "" : errorMessage, duration_ms: durationMs },
  ].slice(-10);

  const patch = {
    status: next.status,
    attempt_count: attemptCount,
    last_attempt_at: timestamp,
    last_http_status: responseStatus,
    last_error: next.status === "delivered" ? "" : errorMessage || `HTTP ${responseStatus}`,
    response_excerpt: responseExcerpt,
    next_attempt_at: next.nextAttemptAt || "",
    delivered_at: next.status === "delivered" ? timestamp : "",
    duration_ms: durationMs,
    attempts,
  };
  await db.WebhookDelivery.update(delivery.id, patch);

  let target = "";
  try { target = new URL(delivery.endpoint_url).host; } catch { target = delivery.endpoint_url || ""; }
  await logIntegration(db, {
    store_id: delivery.store_id,
    kind: "webhook",
    action: event || delivery.event,
    target,
    status: next.status === "delivered" ? "success" : "failed",
    reason: next.status === "delivered" ? "" : `${errorMessage || `HTTP ${responseStatus}`} — المحاولة ${attemptCount}`,
    duration_ms: durationMs,
    attempts: attemptCount,
    ref_id: delivery.id,
    retryable: next.status !== "delivered" && next.status !== "failed",
  });

  return { ...patch, id: delivery.id };
}

/**
 * Emit one outbound event for a store. Respects the store's subscribed events,
 * signs the payload when a secret exists, and never throws into the caller.
 */
export async function emitStoreWebhook({ base44, store, event, data = {}, idempotencyKey = "", force = false }) {
  const endpoint = validateWebhookUrl(store?.order_webhook_url);
  if (!endpoint || !store?.id || !event) return null;
  const db = base44.asServiceRole.entities;
  try {
    await assertPlanFeature(db, store.id, "webhooks");
  } catch {
    return null;
  }

  if (!force) {
    const settings = asArray(await db.StoreSetting.filter({ store_id: store.id }, { limit: 1 }))[0];
    const events = Array.isArray(settings?.webhook_events) && settings.webhook_events.length
      ? settings.webhook_events
      : DEFAULT_WEBHOOK_EVENTS;
    if (!events.includes(event)) return null;
  }

  try {
    const key = idempotencyKey || `${event}:${data?.order?.id || data?.id || nowIso()}`;
    const existing = asArray(await db.WebhookDelivery.filter(
      { store_id: store.id, idempotency_key: key },
      { limit: 1 },
    ))[0];
    if (existing) return existing.id;

    const body = JSON.stringify({
      event,
      sent_at: nowIso(),
      store: { id: store.id, name: store.name, slug: store.slug },
      ...data,
    });
    const delivery = await db.WebhookDelivery.create({
      store_id: store.id,
      event,
      endpoint_url: endpoint,
      payload: body,
      idempotency_key: key,
      status: "pending",
      attempt_count: 0,
      max_attempts: WEBHOOK_MAX_ATTEMPTS,
      next_attempt_at: nowIso(),
      attempts: [],
    });

    const secret = String(store.order_webhook_secret || "").trim();
    await attemptWebhookDelivery({ db, delivery, secret, event });
    return delivery.id;
  } catch {
    // Webhook infrastructure must never fail the business operation it reports.
    return null;
  }
}

const orderPayload = (order) => ({
  id: order.id,
  order_number: order.order_number,
  status: order.status,
  payment_method: order.payment_method,
  payment_status: order.payment_status,
  customer_name: order.customer_name,
  phone: order.phone,
  wilaya_code: order.wilaya_code,
  wilaya_name: order.wilaya_name,
  municipality: order.municipality || "",
  address: order.address,
  subtotal: order.subtotal,
  discount_total: order.discount_total,
  delivery_fee: order.delivery_fee,
  total: order.total,
  notes: order.notes || "",
  created_at: order.created_date || nowIso(),
});

export async function sendOrderWebhook({ base44, store, order, items }) {
  if (!order?.id) return null;
  return emitStoreWebhook({
    base44,
    store,
    event: "order.created",
    idempotencyKey: `order.created:${order.id}`,
    data: {
      order: orderPayload(order),
      items: (items || []).map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        variant_label: item.variant_label || "",
        quantity: item.quantity,
        unit_price: item.unit_price,
        line_total: item.line_total,
      })),
    },
  });
}

export async function emitOrderStatusWebhook({ base44, store, order, status }) {
  const event =
    status === "confirmed" ? "order.confirmed"
      : ["shipped", "in_transit"].includes(status) ? "order.shipped"
        : status === "delivered" ? "order.delivered"
          : ["returned", "refused", "cancelled"].includes(status) ? "order.returned"
            : "";
  if (!event || !order?.id) return null;
  return emitStoreWebhook({
    base44,
    store,
    event,
    idempotencyKey: `${event}:${order.id}:${status}`,
    data: { order: orderPayload(order), status },
  });
}

export async function emitStockWebhook({ base44, store, product, quantity, reason = "" }) {
  if (!product?.id) return null;
  return emitStoreWebhook({
    base44,
    store,
    event: "stock.changed",
    idempotencyKey: `stock.changed:${product.id}:${nowIso()}`,
    data: {
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku || "",
        stock_quantity: Number(quantity ?? product.stock_quantity ?? 0),
      },
      reason,
    },
  });
}

export async function retryWebhookDeliveryById({ base44, storeId, deliveryId }) {
  const db = base44.asServiceRole.entities;
  const delivery = await db.WebhookDelivery.get(deliveryId).catch(() => null);
  if (!delivery || delivery.store_id !== storeId) throw new Error("سجل Webhook غير موجود");
  if (delivery.status === "delivered") throw new Error("تم تسليم هذا الحدث بنجاح ولا يحتاج إلى إعادة إرسال");
  const store = await db.Store.get(storeId).catch(() => null);
  const secret = String(store?.order_webhook_secret || "").trim();
  const retryable = { ...delivery, status: "pending" };
  await db.WebhookDelivery.update(delivery.id, { status: "pending", next_attempt_at: nowIso() });
  return attemptWebhookDelivery({ db, delivery: retryable, secret, event: delivery.event });
}

export async function processDueWebhookDeliveries({ base44, storeId, limit = 10 }) {
  const db = base44.asServiceRole.entities;
  const now = nowIso();
  const due = asArray(await db.WebhookDelivery.filter({
    store_id: storeId,
    status: { $in: ["pending", "retrying"] },
    next_attempt_at: { $lte: now },
  }, { sort: "next_attempt_at", limit: Math.min(25, Math.max(1, limit)) }));
  const store = await db.Store.get(storeId).catch(() => null);
  const secret = String(store?.order_webhook_secret || "").trim();
  const results = [];
  for (const delivery of due) {
    results.push(await attemptWebhookDelivery({ db, delivery, secret, event: delivery.event }));
  }
  return results;
}