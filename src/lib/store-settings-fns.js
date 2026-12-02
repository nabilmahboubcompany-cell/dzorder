import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getStorePlanContext } from "@/lib/plan-entitlements.server";
import { getMonthlyQuotaWindow } from "@/lib/billing-domain";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "");

const COLORS = ["green", "blue", "purple", "yellow", "orange", "red", "pink", "gray"];
const SPAM_RULE_KEYS = ["honeypot", "fast_fill", "invalid_phone", "blocked_customer", "no_user_agent", "repeat_ip"];

export const SUGGESTED_REASONS = [
  "الزبون لم يرد على الهاتف",
  "الزبون ألغى بعد الاتصال",
  "السعر مرتفع بالنسبة للزبون",
  "لا يوجد مخزون",
  "عنوان أو ولاية غير مغطاة",
  "طلب مكرر",
  "الزبون طلب تأجيل التسليم",
];

const DEFAULT_SETTING = {
  status_tags_enabled: false,
  spam_level: "standard",
  spam_rules: ["honeypot", "fast_fill", "invalid_phone", "blocked_customer"],
  spam_digest_enabled: false,
  spam_digest_hour: 20,
  snap_pixel_id: "",
  google_ads_id: "",
  ga4_measurement_id: "",
  gtm_container_id: "",
};

async function access(db, user, permission = "store.manage") {
  const resolved = await resolveStoreAccess({ asServiceRole: { entities: db } }, user);
  if (!resolved.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
  if (permission) requirePermission(resolved, permission);
  return resolved;
}

async function loadSetting(db, storeId) {
  const row = asArray(await db.StoreSetting.filter({ store_id: storeId }, { limit: 1 }))[0];
  if (row) return { ...DEFAULT_SETTING, ...row };
  const created = await db.StoreSetting.create({ store_id: storeId, ...DEFAULT_SETTING });
  return { ...DEFAULT_SETTING, ...created };
}

async function ensureDefaultLocation(db, store) {
  const rows = asArray(await db.StockLocation.filter({ store_id: store.id }, { sort: "created_date", limit: 50 }));
  if (rows.length) return rows;
  const created = await db.StockLocation.create({
    store_id: store.id,
    name: "المستودع الرئيسي",
    city: store.wilaya_name || "",
    address: store.address || "",
    is_default: true,
  });
  return [created];
}

const statusPayload = (row) => ({
  id: row.id,
  name: row.name || "",
  description: row.description || "",
  color: row.color || "gray",
  position: round(row.position),
});

// Everything the settings hub renders in one round trip.
export const getSettingsHub = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const { store, isOwner } = await access(db, context.user, null);

    const [setting, statuses, reasons, locations, domains, spamRows, teamRows] = await Promise.all([
      loadSetting(db, store.id),
      db.CustomStatus.filter({ store_id: store.id }, { sort: "position", limit: 60 }),
      db.CancellationReason.filter({ store_id: store.id }, { sort: "sort_order", limit: 60 }),
      ensureDefaultLocation(db, store),
      db.StoreDomain.filter({ store_id: store.id }, { sort: "created_date", limit: 30 }),
      db.SpamBlock.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }),
      db.TeamMember.filter({ store_id: store.id, status: "active" }, { limit: 100 }),
    ]);

    const [levels, movements, productRows, landingRows] = await Promise.all([
      db.StockLevel.filter({ store_id: store.id }, { limit: 500 }),
      db.InventoryMovement.filter({ store_id: store.id, type: "transfer" }, { sort: "-created_date", limit: 40 }),
      db.Product.filter({ store_id: store.id }, { limit: 300 }),
      db.ProductLanding.filter({ store_id: store.id }, { limit: 200 }),
    ]);

    let plan = null;
    let subscription = null;
    try {
      const ctx = await getStorePlanContext(db, store.id);
      plan = ctx.plan;
      subscription = ctx.subscription;
    } catch {
      plan = null;
    }

    const window = getMonthlyQuotaWindow(new Date(), subscription?.orders_period_start);
    const orders = asArray(
      await db.Order.filter(
        {
          store_id: store.id,
          status: { $ne: "held" },
          is_test: { $ne: true },
          created_date: { $gte: window.start_at },
        },
        { limit: 1000 },
      ),
    );

    return {
      is_owner: isOwner,
      store: {
        id: store.id,
        name: store.name || "",
        slug: store.slug || "",
        logo_url: store.logo_url || "",
      },
      setting: {
        status_tags_enabled: setting.status_tags_enabled === true,
        spam_level: setting.spam_level || "standard",
        spam_rules: asArray(setting.spam_rules).filter((key) => SPAM_RULE_KEYS.includes(key)),
        spam_digest_enabled: setting.spam_digest_enabled === true,
        spam_digest_hour: round(setting.spam_digest_hour) || 20,
        snap_pixel_id: setting.snap_pixel_id || "",
        google_ads_id: setting.google_ads_id || "",
        ga4_measurement_id: setting.ga4_measurement_id || "",
        gtm_container_id: setting.gtm_container_id || "",
        meta_pixel_id: store.meta_pixel_id || "",
        tiktok_pixel_id: store.tiktok_pixel_id || "",
      },
      statuses: asArray(statuses).map(statusPayload),
      reasons: asArray(reasons).map((row) => ({
        id: row.id,
        label: row.label || "",
        usage_count: round(row.usage_count),
      })),
      locations: asArray(locations).map((row) => ({
        id: row.id,
        name: row.name || "",
        city: row.city || "",
        address: row.address || "",
        is_default: row.is_default === true,
      })),
      levels: asArray(levels).map((row) => ({
        id: row.id,
        location_id: row.location_id,
        location_name: row.location_name || "",
        product_id: row.product_id,
        product_name: row.product_name || "",
        quantity: round(row.quantity),
      })),
      movements: asArray(movements).map((row) => ({
        id: row.id,
        product_name: row.product_name || "",
        quantity: round(row.quantity),
        reason: row.reason || "",
        transfer_ref: row.transfer_ref || "",
        created_date: row.created_date,
        created_by_name: row.created_by_name || "",
      })),
      domains: asArray(domains).map((row) => ({
        id: row.id,
        domain: row.domain || "",
        kind: row.kind || "custom",
        status: row.status || "pending",
        verify_token: row.verify_token || "",
        certificate: row.certificate || "",
        last_checked_at: row.last_checked_at || "",
        error: row.error || "",
      })),
      blocks: asArray(spamRows)
        .filter((row) => row.kind === "block")
        .map((row) => ({ id: row.id, type: row.type, value: row.value, note: row.note || "" })),
      trusted: asArray(spamRows)
        .filter((row) => row.kind === "trusted")
        .map((row) => ({ id: row.id, type: row.type, value: row.value, note: row.note || "" })),
      products: asArray(productRows)
        .slice(0, 200)
        .map((row) => ({ id: row.id, name: row.name || "", stock_quantity: round(row.stock_quantity) })),
      usage: {
        orders: orders.length,
        products: asArray(productRows).length,
        landings: asArray(landingRows).length,
        seats: asArray(teamRows).length,
      },
      plan: plan
        ? {
            name: plan.name || "",
            slug: plan.slug || "",
            max_orders_per_month: round(plan.max_orders_per_month),
            max_products: round(plan.max_products),
            max_landings: round(plan.limits?.max_landing_pages),
            max_seats: round(plan.limits?.max_team_members),
            max_stores: round(plan.limits?.max_stores) || 1,
          }
        : null,
      subscription: subscription
        ? { status: subscription.status || "", period_end: subscription.current_period_end || "" }
        : null,
      public_url: `https://${store.slug}.dzorder.app`,
    };
  });

export const saveProjectProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      logo_url: z.string().max(1000).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    await db.Store.update(store.id, { name: data.name.trim(), logo_url: data.logo_url || "" });
    return { saved: true };
  });

export const saveStatusTagSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const setting = await loadSetting(db, store.id);
    await db.StoreSetting.update(setting.id, { status_tags_enabled: data.enabled });
    return { saved: true };
  });

export const saveCustomStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(1).max(50),
      description: z.string().max(200).optional().default(""),
      color: z.enum(COLORS).default("green"),
      position: z.number().int().min(0).max(200).optional().default(0),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      description: (data.description || "").trim(),
      color: data.color,
      position: data.position ?? 0,
      is_active: true,
    };
    if (data.id) {
      const row = await db.CustomStatus.get(data.id).catch(() => null);
      if (!row || row.store_id !== store.id) throw new Error("الحالة غير موجودة");
      await db.CustomStatus.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.CustomStatus.create(payload);
    return { id: created.id };
  });

export const deleteCustomStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const row = await db.CustomStatus.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("الحالة غير موجودة");
    await db.CustomStatus.delete(data.id);
    return { deleted: true };
  });

export const reorderCustomStatuses = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().min(1).max(64)).max(60) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const rows = asArray(await db.CustomStatus.filter({ store_id: store.id }, { limit: 60 }));
    const owned = new Set(rows.map((row) => row.id));
    const ordered = data.ids.filter((id) => owned.has(id));
    await db.CustomStatus.bulkUpdate(
      ordered.map((id, index) => ({ id, position: index })),
    );
    return { saved: ordered.length };
  });

export const saveCancellationReason = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ label: z.string().min(2).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const rows = asArray(await db.CancellationReason.filter({ store_id: store.id }, { limit: 60 }));
    const label = data.label.trim();
    if (rows.some((row) => row.label.trim() === label)) throw new Error("هذا السبب موجود بالفعل");
    const created = await db.CancellationReason.create({
      store_id: store.id,
      label,
      sort_order: rows.length,
      usage_count: 0,
      is_active: true,
    });
    return { id: created.id };
  });

export const deleteCancellationReason = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const row = await db.CancellationReason.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("السبب غير موجود");
    await db.CancellationReason.delete(data.id);
    return { deleted: true };
  });

export const useSuggestedReasons = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const rows = asArray(await db.CancellationReason.filter({ store_id: store.id }, { limit: 60 }));
    const existing = new Set(rows.map((row) => row.label.trim()));
    const missing = SUGGESTED_REASONS.filter((label) => !existing.has(label));
    if (!missing.length) return { added: 0 };
    await db.CancellationReason.bulkCreate(
      missing.map((label, index) => ({
        store_id: store.id,
        label,
        sort_order: rows.length + index,
        usage_count: 0,
        is_active: true,
      })),
    );
    return { added: missing.length };
  });

export const saveSpamSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      level: z.enum(["off", "standard", "strict"]),
      rules: z.array(z.enum(SPAM_RULE_KEYS)).max(SPAM_RULE_KEYS.length),
      digest_enabled: z.boolean().optional().default(false),
      digest_hour: z.number().int().min(0).max(23).optional().default(20),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const setting = await loadSetting(db, store.id);
    await db.StoreSetting.update(setting.id, {
      spam_level: data.level,
      spam_rules: data.rules,
      spam_digest_enabled: data.digest_enabled,
      spam_digest_hour: data.digest_hour,
    });
    return { saved: true };
  });

export const addSpamEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["block", "trusted"]),
      type: z.enum(["phone", "ip", "device"]),
      value: z.string().min(3).max(120),
      note: z.string().max(160).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const value = data.type === "phone" ? digits(data.value).slice(-9) : data.value.trim();
    if (!value) throw new Error("أدخل قيمة صحيحة");
    const rows = asArray(await db.SpamBlock.filter({ store_id: store.id }, { limit: 400 }));
    if (rows.some((row) => row.kind === data.kind && row.type === data.type && row.value === value)) {
      throw new Error("هذه القيمة مسجلة بالفعل");
    }
    const created = await db.SpamBlock.create({
      store_id: store.id,
      kind: data.kind,
      type: data.type,
      value,
      note: (data.note || "").trim(),
    });
    return { id: created.id };
  });

export const removeSpamEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const row = await db.SpamBlock.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("السجل غير موجود");
    await db.SpamBlock.delete(data.id);
    return { deleted: true };
  });

export const savePixelSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      meta_pixel_id: z.string().max(60).optional().default(""),
      tiktok_pixel_id: z.string().max(60).optional().default(""),
      snap_pixel_id: z.string().max(60).optional().default(""),
      google_ads_id: z.string().max(60).optional().default(""),
      ga4_measurement_id: z.string().max(60).optional().default(""),
      gtm_container_id: z.string().max(60).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const setting = await loadSetting(db, store.id);
    await db.Store.update(store.id, {
      meta_pixel_id: data.meta_pixel_id.trim(),
      tiktok_pixel_id: data.tiktok_pixel_id.trim(),
    });
    await db.StoreSetting.update(setting.id, {
      snap_pixel_id: data.snap_pixel_id.trim(),
      google_ads_id: data.google_ads_id.trim(),
      ga4_measurement_id: data.ga4_measurement_id.trim(),
      gtm_container_id: data.gtm_container_id.trim(),
    });
    return { saved: true };
  });

const PIXEL_TESTS = {
  meta: {
    label: "Meta",
    pattern: /^\d{8,20}$/,
    hint: "رقم البكسل من Meta Events Manager",
    url: (id) => `https://www.facebook.com/tr/?id=${id}&ev=PageView&noscript=1`,
  },
  tiktok: {
    label: "TikTok",
    pattern: /^[A-Z0-9]{15,30}$/i,
    hint: "معرّف البكسل من TikTok Events Manager",
    url: (id) => `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${id}&lib=ttq`,
  },
  snap: {
    label: "Snap",
    pattern: /^[0-9a-f-]{20,40}$/i,
    hint: "معرّف البكسل من Snapchat Ads Manager",
    url: (id) => `https://sc-static.net/scevent.min.js`,
  },
  google_ads: {
    label: "Google Ads",
    pattern: /^AW-\d{9,12}$/i,
    hint: "معرّف التحويل بصيغة AW-XXXXXXXXX",
    url: (id) => `https://www.googletagmanager.com/gtag/js?id=${id}`,
  },
  ga4: {
    label: "GA4",
    pattern: /^G-[A-Z0-9]{6,15}$/i,
    hint: "معرّف القياس بصيغة G-XXXXXXXX",
    url: (id) => `https://www.googletagmanager.com/gtag/js?id=${id}`,
  },
  gtm: {
    label: "GTM",
    pattern: /^GTM-[A-Z0-9]{4,12}$/i,
    hint: "معرّف الحاوية بصيغة GTM-XXXXXXX",
    url: (id) => `https://www.googletagmanager.com/gtm.js?id=${id}`,
  },
};

export const testPixelEvent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ platform: z.enum(Object.keys(PIXEL_TESTS)), value: z.string().min(1).max(60) }))
  .handler(async ({ data }) => {
    const spec = PIXEL_TESTS[data.platform];
    const value = data.value.trim();
    if (!spec.pattern.test(value)) {
      return {
        ok: false,
        status: 0,
        message: `الصيغة غير صحيحة — ${spec.hint}`,
      };
    }
    const started = Date.now();
    try {
      const response = await fetch(spec.url(value), {
        method: "GET",
        headers: { "user-agent": "DzOrder-PixelTest/1.0" },
        signal: AbortSignal.timeout(8000),
      });
      return {
        ok: response.ok,
        status: response.status,
        message: response.ok
          ? `الصيغة سليمة وخادم ${spec.label} رد بالحالة ${response.status} خلال ${Date.now() - started}ms`
          : `خادم ${spec.label} رد بالحالة ${response.status} — تحقق من المعرّف`,
      };
    } catch (error) {
      return { ok: false, status: 0, message: `تعذر الوصول لخادم ${spec.label}: ${error?.message || "خطأ شبكة"}` };
    }
  });

export const generateSpamDigest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const held = asArray(
      await db.Order.filter({ store_id: store.id, status: "held", created_date: { $gte: since } }, { limit: 200 }),
    );
    const flagged = asArray(
      await db.Order.filter(
        { store_id: store.id, status: { $ne: "held" }, spam_flags: { $exists: true }, created_date: { $gte: since } },
        { limit: 200 },
      ),
    ).filter((row) => asArray(row.spam_flags).length);
    const total = held.length + flagged.length;

    await db.Notification.create({
      store_id: store.id,
      title: total ? `ملخص الحماية: ${total} طلب مشتبه` : "ملخص الحماية: لا اشتباه اليوم",
      message: total
        ? `${held.length} طلب محتجز للمراجعة و${flagged.length} طلب بعلامات اشتباه خلال آخر 24 ساعة.`
        : "لم تُسجّل أي علامات اشتباه خلال آخر 24 ساعة.",
      type: "system",
      is_read: false,
    }).catch(() => null);

    return { held: held.length, flagged: flagged.length, total };
  });

export const addStoreDomain = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ domain: z.string().min(4).max(120) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const domain = data.domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    if (!/^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})+$/.test(domain)) {
      throw new Error("أدخل نطاقًا صحيحًا مثل mystore.com");
    }
    const existing = asArray(await db.StoreDomain.filter({ domain }, { limit: 5 }));
    if (existing.some((row) => row.store_id !== store.id)) {
      throw Object.assign(new Error("هذا النطاق مرتبط بمتجر آخر على المنصة"), { status: 409 });
    }
    if (existing.length) return { id: existing[0].id };
    const created = await db.StoreDomain.create({
      store_id: store.id,
      domain,
      kind: "custom",
      status: "pending",
      verify_token: `dzorder-${Math.random().toString(36).slice(2, 12)}`,
      dns_target: "dzorder.base44.app",
    });
    return { id: created.id };
  });

export const verifyStoreDomain = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const row = await db.StoreDomain.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("النطاق غير موجود");

    const checkedAt = new Date().toISOString();
    try {
      const response = await fetch(`https://${row.domain}/.well-known/dzorder-verify.txt`, {
        signal: AbortSignal.timeout(8000),
        headers: { "user-agent": "DzOrder-DomainVerify/1.0" },
      });
      const body = response.ok ? (await response.text()).trim() : "";
      const verified = response.ok && body.includes(row.verify_token || "");
      await db.StoreDomain.update(row.id, {
        status: verified ? "active" : "failed",
        certificate: verified ? "نشطة" : "لم تُصدر بعد",
        last_checked_at: checkedAt,
        verified_at: verified ? checkedAt : row.verified_at || "",
        error: verified ? "" : `ملف التحقق غير مطابق (الحالة ${response.status})`,
      });
      return {
        verified,
        message: verified
          ? "تم التحقق من النطاق والشهادة نشطة"
          : `لم يُعثر على ملف التحقق على https://${row.domain}/.well-known/dzorder-verify.txt`,
      };
    } catch (error) {
      await db.StoreDomain.update(row.id, {
        status: "failed",
        last_checked_at: checkedAt,
        certificate: "لم تُصدر بعد",
        error: error?.message || "تعذر الوصول للنطاق",
      });
      return { verified: false, message: "تعذر الوصول للنطاق. تأكد من إعدادات DNS." };
    }
  });

export const removeStoreDomain = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user);
    const row = await db.StoreDomain.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("النطاق غير موجود");
    await db.StoreDomain.delete(data.id);
    return { deleted: true };
  });

export const saveStockLocation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(60),
      city: z.string().max(60).optional().default(""),
      address: z.string().max(200).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user, "inventory.write");
    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      city: (data.city || "").trim(),
      address: (data.address || "").trim(),
    };
    if (data.id) {
      const row = await db.StockLocation.get(data.id).catch(() => null);
      if (!row || row.store_id !== store.id) throw new Error("الموقع غير موجود");
      await db.StockLocation.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.StockLocation.create({ ...payload, is_default: false, is_active: true });
    return { id: created.id };
  });

export const deleteStockLocation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user, "inventory.write");
    const row = await db.StockLocation.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("الموقع غير موجود");
    if (row.is_default) throw new Error("لا يمكن حذف الموقع الافتراضي");
    const levels = asArray(await db.StockLevel.filter({ store_id: store.id, location_id: row.id }, { limit: 500 }));
    if (levels.some((level) => round(level.quantity) > 0)) {
      throw new Error("انقل الرصيد من هذا الموقع قبل حذفه");
    }
    await db.StockLevel.deleteMany({ store_id: store.id, location_id: row.id }).catch(() => null);
    await db.StockLocation.delete(row.id);
    return { deleted: true };
  });

export const setLocationStock = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      location_id: z.string().min(1).max(64),
      product_id: z.string().min(1).max(64),
      quantity: z.number().int().min(0).max(1000000),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user, "inventory.write");
    const [location, product] = await Promise.all([
      db.StockLocation.get(data.location_id).catch(() => null),
      db.Product.get(data.product_id).catch(() => null),
    ]);
    if (!location || location.store_id !== store.id) throw new Error("الموقع غير موجود");
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const existing = asArray(
      await db.StockLevel.filter(
        { store_id: store.id, location_id: location.id, product_id: product.id },
        { limit: 1 },
      ),
    )[0];
    const before = round(existing?.quantity);
    const after = round(data.quantity);

    if (existing) {
      await db.StockLevel.update(existing.id, { quantity: after, product_name: product.name, location_name: location.name });
    } else {
      await db.StockLevel.create({
        store_id: store.id,
        location_id: location.id,
        location_name: location.name,
        product_id: product.id,
        product_name: product.name,
        quantity: after,
      });
    }

    if (before !== after) {
      await db.InventoryMovement.create({
        store_id: store.id,
        product_id: product.id,
        product_name: product.name,
        type: "adjustment",
        quantity: Math.abs(after - before),
        stock_before: before,
        stock_after: after,
        reason: `رصيد موقع ${location.name}`,
        source_event: "location_stock",
        created_by_name: context.user.full_name || context.user.email || "",
      });
    }
    return { quantity: after };
  });

export const transferBetweenLocations = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from_id: z.string().min(1).max(64),
      to_id: z.string().min(1).max(64),
      product_id: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(100000),
      reason: z.string().min(2).max(160),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user, "inventory.write");
    if (data.from_id === data.to_id) throw new Error("اختر موقعين مختلفين");

    const [from, to, product] = await Promise.all([
      db.StockLocation.get(data.from_id).catch(() => null),
      db.StockLocation.get(data.to_id).catch(() => null),
      db.Product.get(data.product_id).catch(() => null),
    ]);
    if (!from || from.store_id !== store.id) throw new Error("الموقع المصدر غير موجود");
    if (!to || to.store_id !== store.id) throw new Error("الموقع الهدف غير موجود");
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const rows = asArray(await db.StockLevel.filter({ store_id: store.id, product_id: product.id }, { limit: 20 }));
    const fromLevel = rows.find((row) => row.location_id === from.id);
    const toLevel = rows.find((row) => row.location_id === to.id);
    const available = round(fromLevel?.quantity);
    if (available < data.quantity) throw new Error(`المتوفر في ${from.name}: ${available} فقط`);

    const fromAfter = available - data.quantity;
    const toAfter = round(toLevel?.quantity) + data.quantity;

    if (fromLevel) await db.StockLevel.update(fromLevel.id, { quantity: fromAfter });
    if (toLevel) await db.StockLevel.update(toLevel.id, { quantity: toAfter });
    else
      await db.StockLevel.create({
        store_id: store.id,
        location_id: to.id,
        location_name: to.name,
        product_id: product.id,
        product_name: product.name,
        quantity: toAfter,
      });

    const ref = `TR-${Date.now().toString(36).toUpperCase()}`;
    const actor = context.user.full_name || context.user.email || "";
    for (const [location, before, after, label] of [
      [from, available, fromAfter, "من"],
      [to, round(toLevel?.quantity), toAfter, "إلى"],
    ]) {
      await db.InventoryMovement.create({
        store_id: store.id,
        product_id: product.id,
        product_name: product.name,
        type: "transfer",
        quantity: data.quantity,
        stock_before: before,
        stock_after: after,
        reason: `${data.reason.trim()} — ${label} ${location.name}`,
        transfer_ref: ref,
        source_event: "location_transfer",
        created_by_name: actor,
      });
    }
    return { transfer_ref: ref, from_after: fromAfter, to_after: toAfter };
  });

export const getCancellationReport = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const { store } = await access(db, context.user, "orders.read");
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const rows = asArray(
      await db.OrderCancellation.filter({ store_id: store.id, created_date: { $gte: since } }, { limit: 500 }),
    );
    const grouped = new Map();
    rows.forEach((row) => {
      const label = row.reason_label || "بدون سبب";
      const entry = grouped.get(label) || { label, count: 0, lost: 0 };
      entry.count += 1;
      entry.lost += round(row.lost_total);
      grouped.set(label, entry);
    });
    return {
      total: rows.length,
      total_lost: rows.reduce((sum, row) => sum + round(row.lost_total), 0),
      reasons: [...grouped.values()].sort((a, b) => b.lost - a.lost).slice(0, 8),
    };
  });