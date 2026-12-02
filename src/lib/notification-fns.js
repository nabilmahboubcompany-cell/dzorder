import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";
import {
  DEFAULT_NOTIFICATION_RULES,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENTS,
  typesForCategory,
} from "@/lib/notification-types";
import { pushNotification } from "@/lib/ledger.server";
import { logIntegration } from "@/lib/integration-log.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const CATEGORY_VALUES = NOTIFICATION_CATEGORIES.map((category) => category.value);

async function requireStoreAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, access, store: access.store };
}

async function loadPreferences(db, store, user) {
  const rows = asArray(
    await db.NotificationPreference.filter({ store_id: store.id, created_by_id: user.id }, { limit: 1 }),
  );
  const prefs = rows[0];
  return {
    disabled_categories: Array.isArray(prefs?.disabled_categories) ? prefs.disabled_categories : [],
    email_enabled: !!prefs?.email_enabled,
  };
}

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        category: z.string().max(30).optional(),
        unread_only: z.boolean().optional(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await requireStoreAccess(context);
    const prefs = await loadPreferences(db, store, context.user);
    const disabled = new Set(prefs.disabled_categories);
    const disabledTypes = [...disabled].flatMap((category) => typesForCategory(category));

    const query = {
      store_id: store.id,
      $or: [
        { recipient_email: null },
        { recipient_email: "" },
        { recipient_email: context.user.email || "__none__" },
      ],
    };
    if (data?.unread_only) query.is_read = false;
    if (data?.category && CATEGORY_VALUES.includes(data.category)) {
      query.type = { $in: typesForCategory(data.category) };
    } else if (disabledTypes.length) {
      query.type = { $nin: disabledTypes };
    }

    const [page, unread] = await Promise.all([
      db.Notification.filter(query, { sort: "-created_date", limit: 100 }),
      db.Notification.count({ ...query, is_read: false }),
    ]);

    return {
      notifications: asArray(page).map((row) => ({
        id: row.id,
        title: row.title,
        message: row.message || "",
        type: row.type || "system",
        is_read: !!row.is_read,
        link: row.link || "",
        created_date: row.created_date,
        email_status: row.email_status || "",
      })),
      unread,
      hidden_categories: [...disabled],
      role: access.role,
      is_owner: access.isOwner,
    };
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireStoreAccess(context);
    const row = await db.Notification.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw Object.assign(new Error("الإشعار غير موجود"), { status: 404 });
    if (row.recipient_email && row.recipient_email !== (context.user.email || "")) {
      throw Object.assign(new Error("غير مصرح"), { status: 403 });
    }
    await db.Notification.update(row.id, { is_read: true });
    return { ok: true };
  });

export const markAllNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireStoreAccess(context);
    await db.Notification.updateMany(
      {
        store_id: store.id,
        is_read: false,
        $or: [
          { recipient_email: null },
          { recipient_email: "" },
          { recipient_email: context.user.email || "__none__" },
        ],
      },
      { $set: { is_read: true } },
    );
    return { ok: true };
  });

export const getNotificationPreferences = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireStoreAccess(context);
    const prefs = await loadPreferences(db, store, context.user);
    return {
      ...prefs,
      categories: NOTIFICATION_CATEGORIES,
      email_available: true,
      sms_available: false,
    };
  });

export const saveNotificationPreferences = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      disabled_categories: z.array(z.string().max(30)).max(20),
      email_enabled: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireStoreAccess(context);
    const disabled = [...new Set(data.disabled_categories.filter((value) => CATEGORY_VALUES.includes(value)))];
    const rows = asArray(
      await db.NotificationPreference.filter({ store_id: store.id, created_by_id: context.user.id }, { limit: 1 }),
    );
    const payload = {
      store_id: store.id,
      user_email: context.user.email || "",
      disabled_categories: disabled,
      email_enabled: !!data.email_enabled,
    };
    if (rows[0]) await db.NotificationPreference.update(rows[0].id, payload);
    else await db.NotificationPreference.create(payload);
    return { ok: true, ...payload };
  });

const normalizeRules = (rules) => {
  const byEvent = new Map((Array.isArray(rules) ? rules : []).map((rule) => [rule?.event, rule]));
  return DEFAULT_NOTIFICATION_RULES.map((fallback) => {
    const rule = byEvent.get(fallback.event);
    return {
      event: fallback.event,
      in_app: rule ? rule.in_app !== false : fallback.in_app,
      whatsapp: rule ? !!rule.whatsapp : fallback.whatsapp,
      email: rule ? !!rule.email : fallback.email,
    };
  });
};

export const getNotificationMatrix = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireStoreAccess(context);
    const prefs = asArray(
      await db.NotificationPreference.filter({ store_id: store.id, created_by_id: context.user.id }, { limit: 1 }),
    )[0];
    return {
      events: NOTIFICATION_EVENTS,
      channels: NOTIFICATION_CHANNELS,
      rules: normalizeRules(prefs?.rules),
      whatsapp_number: prefs?.whatsapp_number || "",
      email_available: true,
      whatsapp_available: false,
    };
  });

export const saveNotificationMatrix = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rules: z
        .array(
          z.object({
            event: z.string().max(40),
            in_app: z.boolean(),
            whatsapp: z.boolean(),
            email: z.boolean(),
          }),
        )
        .max(30),
      whatsapp_number: z.string().max(20).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireStoreAccess(context);
    const rules = normalizeRules(data.rules);
    const existing = asArray(
      await db.NotificationPreference.filter({ store_id: store.id, created_by_id: context.user.id }, { limit: 1 }),
    )[0];
    const payload = {
      store_id: store.id,
      user_email: context.user.email || "",
      rules,
      whatsapp_number: String(data.whatsapp_number || "").trim().slice(0, 20),
    };
    if (existing) await db.NotificationPreference.update(existing.id, payload);
    else await db.NotificationPreference.create(payload);
    return { ok: true, rules };
  });

export const sendTestNotification = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ event: z.string().max(40) }))
  .handler(async ({ data, context }) => {
    const { base44, db, store } = await requireStoreAccess(context);
    const meta = NOTIFICATION_EVENTS.find((event) => event.key === data.event);
    if (!meta) throw new Error("حدث غير معروف");
    const prefs = asArray(
      await db.NotificationPreference.filter({ store_id: store.id, created_by_id: context.user.id }, { limit: 1 }),
    )[0];
    const rule = normalizeRules(prefs?.rules).find((item) => item.event === data.event);
    const results = [];
    const started = Date.now();

    if (rule?.in_app) {
      await pushNotification(db, {
        store_id: store.id,
        type: meta.type,
        title: `اختبار: ${meta.label}`,
        message: "هذا إشعار تجريبي من مصفوفة الإشعارات.",
        event_key: data.event,
      });
      results.push({ channel: "in_app", status: "success", message: "أُضيف إلى مركز الإشعارات" });
    } else {
      results.push({ channel: "in_app", status: "skipped", message: "القناة معطّلة لهذا الحدث" });
    }

    if (rule?.email) {
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: context.user.email,
          subject: `اختبار إشعار — ${meta.label}`,
          body: `هذا بريد تجريبي من ${store.name || "متجرك"} عبر DzOrder.`,
        });
        results.push({ channel: "email", status: "success", message: `أُرسل إلى ${context.user.email}` });
      } catch (error) {
        results.push({
          channel: "email",
          status: "failed",
          message: String(error?.message || error).slice(0, 160) || "تعذّر إرسال البريد",
        });
      }
    } else {
      results.push({ channel: "email", status: "skipped", message: "القناة معطّلة لهذا الحدث" });
    }

    if (rule?.whatsapp) {
      results.push({
        channel: "whatsapp",
        status: "skipped",
        message: prefs?.whatsapp_number
          ? "لا يوجد مزود واتساب مربوط بالمنصة بعد"
          : "أضف رقم واتساب أولاً — لا يوجد مزود مربوط بعد",
      });
    } else {
      results.push({ channel: "whatsapp", status: "skipped", message: "القناة معطّلة لهذا الحدث" });
    }

    await logIntegration(db, {
      store_id: store.id,
      kind: "notification",
      action: `اختبار إشعار — ${meta.label}`,
      target: context.user.email || "",
      status: results.some((row) => row.status === "failed") ? "failed" : "success",
      reason: results.map((row) => `${row.channel}: ${row.status}`).join(" · "),
      duration_ms: Date.now() - started,
    });

    return { results };
  });