import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { buildAudience } from "@/lib/marketing.server";
import { digits, renderMessage } from "@/lib/marketing";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const DAY_MS = 24 * 60 * 60 * 1000;

async function marketingContext(base44, user) {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { store: access.store, db: base44.asServiceRole.entities, access };
}

const leanRecipient = (row) => ({
  id: row.id,
  customer_name: row.customer_name || "",
  phone: row.phone || "",
  channel: row.channel || "whatsapp",
  body: row.body || "",
  status: row.status || "pending",
  scheduled_at: row.scheduled_at || "",
  sent_at: row.sent_at || "",
  source: row.source || "campaign",
  campaign_name: row.campaign_name || "",
  rule_name: row.rule_name || "",
  order_number: row.order_number || "",
  converted: Boolean(row.converted),
});

export const getMarketingOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const since = new Date(Date.now() - 30 * DAY_MS).toISOString();

    const [campaignRows, pendingRows, sentLast30, convertedTotal, convRows] = await Promise.all([
      db.MessageCampaign.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
      db.CampaignRecipient.filter(
        { store_id: store.id, status: "pending" },
        { sort: "scheduled_at", limit: 200 },
      ),
      db.CampaignRecipient.count({ store_id: store.id, sent_at: { $gte: since } }),
      db.CampaignRecipient.count({ store_id: store.id, converted: true }),
      db.CampaignRecipient.aggregate({
        query: { store_id: store.id, converted: true },
        groupBy: "campaign_id",
      }),
    ]);

    const conversions = {};
    (convRows?.rows ?? []).forEach((row) => {
      if (row.campaign_id) conversions[row.campaign_id] = row.count || 0;
    });

    const campaigns = asArray(campaignRows).map((row) => ({
      id: row.id,
      name: row.name || "",
      channel: row.channel || "whatsapp",
      audience: row.audience || "all",
      wilaya_code: row.wilaya_code || "",
      status: row.status || "running",
      recipients_count: round(row.recipients_count),
      sent_count: round(row.sent_count),
      converted: conversions[row.id] || 0,
      created_date: row.created_date || "",
    }));

    const now = Date.now();
    const pending = asArray(pendingRows);
    const due = pending.filter((row) => !row.scheduled_at || new Date(row.scheduled_at).getTime() <= now);
    const later = pending.filter((row) => row.scheduled_at && new Date(row.scheduled_at).getTime() > now);

    return {
      campaigns,
      outbox: { due: due.map(leanRecipient), later: later.map(leanRecipient) },
      stats: {
        sentLast30,
        pending: pending.length,
        convertedTotal,
        activeCampaigns: campaigns.filter((row) => row.status === "running").length,
      },
    };
  });

export const previewAudience = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      audience: z.enum(["all", "delivered", "inactive", "abandoned", "wilaya"]),
      wilaya_code: z.string().max(8).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    if (data.audience === "wilaya" && !data.wilaya_code) return { count: 0, sample: [] };
    const rows = await buildAudience(db, store, data.audience, data.wilaya_code || "");
    return {
      count: rows.length,
      sample: rows.slice(0, 3).map((row) => ({ name: row.name, phone: row.phone })),
    };
  });

export const createCampaign = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      channel: z.enum(["whatsapp", "sms"]),
      audience: z.enum(["all", "delivered", "inactive", "abandoned", "wilaya"]),
      wilaya_code: z.string().max(8).optional().nullable(),
      message_body: z.string().min(4).max(900),
    }),
  )
  .handler(async ({ data, context }) => {
    const { store, db, access } = await marketingContext(context.getBase44(), context.user);
    if (data.audience === "wilaya" && !data.wilaya_code) {
      throw Object.assign(new Error("حدد رمز الولاية"), { status: 400 });
    }

    const audience = await buildAudience(db, store, data.audience, data.wilaya_code || "");
    if (!audience.length) {
      throw Object.assign(new Error("لا يوجد زبائن في هذه الشريحة"), { status: 400 });
    }

    const targets = audience.slice(0, 500);
    const campaign = await db.MessageCampaign.create({
      store_id: store.id,
      name: data.name,
      channel: data.channel,
      audience: data.audience,
      wilaya_code: data.wilaya_code || "",
      message_body: data.message_body,
      status: "running",
      recipients_count: targets.length,
      sent_count: 0,
      created_by_name: access.member?.full_name || context.user?.full_name || "",
    });

    await db.CampaignRecipient.bulkCreate(
      targets.map((row) => ({
        store_id: store.id,
        campaign_id: campaign.id,
        campaign_name: campaign.name,
        source: "campaign",
        customer_name: row.name,
        phone: row.phone,
        channel: data.channel,
        body: renderMessage(data.message_body, { name: row.name, store: store.name }),
        status: "pending",
        scheduled_at: new Date().toISOString(),
        converted: false,
      })),
    );

    return { id: campaign.id, count: targets.length, truncated: audience.length > targets.length };
  });

export const deleteCampaign = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const campaign = await db.MessageCampaign.get(data.id).catch(() => null);
    if (!campaign || campaign.store_id !== store.id) {
      throw Object.assign(new Error("الحملة غير موجودة"), { status: 404 });
    }
    await db.CampaignRecipient.deleteMany({ store_id: store.id, campaign_id: campaign.id });
    await db.MessageCampaign.delete(campaign.id);
    return { ok: true };
  });

export const markRecipient = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["sent", "skipped"]) }))
  .handler(async ({ data, context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const row = await db.CampaignRecipient.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) {
      throw Object.assign(new Error("الرسالة غير موجودة"), { status: 404 });
    }

    await db.CampaignRecipient.update(row.id, {
      status: data.status,
      sent_at: data.status === "sent" ? new Date().toISOString() : row.sent_at || "",
    });

    if (data.status === "sent") {
      if (row.campaign_id) {
        const campaign = await db.MessageCampaign.get(row.campaign_id).catch(() => null);
        if (campaign) {
          await db.MessageCampaign.update(campaign.id, {
            sent_count: round(campaign.sent_count) + 1,
          });
        }
      }
      if (row.rule_id) {
        const rule = await db.AutomationRule.get(row.rule_id).catch(() => null);
        if (rule) {
          await db.AutomationRule.update(rule.id, { sent_count: round(rule.sent_count) + 1 });
        }
      }
    }

    return { ok: true };
  });

export const listAutomationRules = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const rows = asArray(
      await db.AutomationRule.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
    );
    return rows.map((row) => ({
      id: row.id,
      name: row.name || "",
      trigger: row.trigger || "order_created",
      delay_hours: round(row.delay_hours),
      channel: row.channel || "whatsapp",
      body: row.body || "",
      is_active: row.is_active !== false,
      sent_count: round(row.sent_count),
    }));
  });

export const saveAutomationRule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(80),
      trigger: z.enum(["order_created", "order_delivered", "cart_abandoned"]),
      delay_hours: z.number().int().min(0).max(720),
      channel: z.enum(["whatsapp", "sms"]),
      body: z.string().min(4).max(900),
      is_active: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const payload = {
      name: data.name,
      trigger: data.trigger,
      delay_hours: data.delay_hours,
      channel: data.channel,
      body: data.body,
      is_active: data.is_active,
    };

    if (data.id) {
      const existing = await db.AutomationRule.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) {
        throw Object.assign(new Error("القاعدة غير موجودة"), { status: 404 });
      }
      await db.AutomationRule.update(existing.id, payload);
      return { id: existing.id };
    }

    const created = await db.AutomationRule.create({ store_id: store.id, sent_count: 0, ...payload });
    return { id: created.id };
  });

export const deleteAutomationRule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const rule = await db.AutomationRule.get(data.id).catch(() => null);
    if (!rule || rule.store_id !== store.id) {
      throw Object.assign(new Error("القاعدة غير موجودة"), { status: 404 });
    }
    await db.CampaignRecipient.deleteMany({
      store_id: store.id,
      rule_id: rule.id,
      status: "pending",
    });
    await db.AutomationRule.delete(rule.id);
    return { ok: true };
  });

export const getAutomationLog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { store, db } = await marketingContext(context.getBase44(), context.user);
    const rows = asArray(
      await db.CampaignRecipient.filter(
        { store_id: store.id, source: "automation", status: "sent" },
        { sort: "-sent_at", limit: 40 },
      ),
    );
    return rows.map(leanRecipient);
  });