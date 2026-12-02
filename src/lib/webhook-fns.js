import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import {
  emitStoreWebhook,
  processDueWebhookDeliveries,
  retryWebhookDeliveryById,
} from "@/lib/webhook.server";
import { DEFAULT_WEBHOOK_EVENTS, WEBHOOK_EVENT_VALUES, validateWebhookUrl } from "@/lib/webhook-retry.js";

const asArray = (result) => (Array.isArray(result) ? result : result?.items ?? []);

const webhookView = (row) => {
  let endpointHost = "";
  try { endpointHost = new URL(row.endpoint_url).host; } catch { /* invalid legacy URL */ }
  return {
    id: row.id,
    event: row.event,
    endpoint_host: endpointHost,
    status: row.status,
    attempt_count: Number(row.attempt_count || 0),
    max_attempts: Number(row.max_attempts || 6),
    next_attempt_at: row.next_attempt_at || "",
    last_attempt_at: row.last_attempt_at || "",
    last_http_status: Number(row.last_http_status || 0),
    last_error: row.last_error || "",
    delivered_at: row.delivered_at || "",
    created_date: row.created_date || "",
    duration_ms: Number(row.duration_ms || 0),
    attempts: Array.isArray(row.attempts) ? row.attempts : [],
  };
};

const randomSecret = () => {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `whsec_${Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

export const getWebhookSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    const settings = asArray(await db.StoreSetting.filter({ store_id: access.store.id }, { limit: 1 }))[0];
    const events = Array.isArray(settings?.webhook_events) && settings.webhook_events.length
      ? settings.webhook_events
      : DEFAULT_WEBHOOK_EVENTS;
    return {
      url: access.store.order_webhook_url || "",
      secret: access.store.order_webhook_secret || "",
      events,
    };
  });

export const saveWebhookSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      url: z.string().max(500).optional().nullable(),
      events: z.array(z.enum(WEBHOOK_EVENT_VALUES)).max(10).optional(),
      rotate_secret: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    await assertPlanFeature(db, access.store.id, "webhooks");

    const rawUrl = String(data.url || "").trim();
    const url = rawUrl ? validateWebhookUrl(rawUrl) : "";
    if (rawUrl && !url) throw new Error("الرابط يجب أن يكون HTTPS وعنواناً عاماً");

    const patch = { order_webhook_url: url || "" };
    if (data.rotate_secret) patch.order_webhook_secret = randomSecret();
    await db.Store.update(access.store.id, patch);

    if (Array.isArray(data.events)) {
      const settings = asArray(await db.StoreSetting.filter({ store_id: access.store.id }, { limit: 1 }))[0];
      const events = data.events.length ? data.events : DEFAULT_WEBHOOK_EVENTS;
      if (settings) await db.StoreSetting.update(settings.id, { webhook_events: events });
      else await db.StoreSetting.create({ store_id: access.store.id, webhook_events: events });
    }

    const updated = await db.Store.get(access.store.id);
    return { url: updated.order_webhook_url || "", secret: updated.order_webhook_secret || "" };
  });

export const sendTestWebhook = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    await assertPlanFeature(db, access.store.id, "webhooks");
    if (!access.store.order_webhook_url) throw new Error("أضف رابط Webhook أولاً ثم أرسل تجربة");

    const deliveryId = await emitStoreWebhook({
      base44,
      store: access.store,
      event: "webhook.test",
      force: true,
      idempotencyKey: `webhook.test:${Date.now()}`,
      data: {
        test: true,
        order: {
          id: "test-order",
          order_number: "TEST-0001",
          status: "new",
          customer_name: "زبون تجريبي",
          phone: "0555000000",
          total: 2500,
        },
      },
    });
    if (!deliveryId) throw new Error("تعذّر إنشاء محاولة الإرسال");
    const delivery = await db.WebhookDelivery.get(deliveryId);
    return {
      id: deliveryId,
      status: delivery?.status || "failed",
      http_status: Number(delivery?.last_http_status || 0),
      error: delivery?.last_error || "",
    };
  });

export const getWebhookDeliveries = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(1).max(100).optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    await assertPlanFeature(base44.asServiceRole.entities, access.store.id, "webhooks");
    const rows = asArray(await base44.asServiceRole.entities.WebhookDelivery.filter(
      { store_id: access.store.id },
      { sort: "-created_date", limit: data?.limit || 50 },
    ));
    return rows.map(webhookView);
  });

export const retryWebhookDelivery = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    await assertPlanFeature(base44.asServiceRole.entities, access.store.id, "webhooks");
    const result = await retryWebhookDeliveryById({
      base44,
      storeId: access.store.id,
      deliveryId: data.id,
    });
    return { id: result.id, status: result.status, attempt_count: result.attempt_count };
  });

export const processWebhookQueue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(1).max(25).optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    requirePermission(access, "store.manage");
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    await assertPlanFeature(base44.asServiceRole.entities, access.store.id, "webhooks");
    const results = await processDueWebhookDeliveries({
      base44,
      storeId: access.store.id,
      limit: data?.limit || 10,
    });
    return { processed: results.length, results: results.map(({ id, status, attempt_count, last_http_status }) => ({
      id, status, attempt_count, last_http_status,
    })) };
  });