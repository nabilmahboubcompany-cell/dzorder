import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { FORM_TYPE_VALUES, orderFormPayload, resolveOrderForm, validateAnswers } from "@/lib/order-form";
import { isValidDzPhone } from "@/lib/phone";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const cleanSlug = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const uniqueSlug = async (db, storeId, base, ignoreId = "") => {
  let slug = cleanSlug(base) || "form";
  for (let index = 0; index < 40; index += 1) {
    const candidate = index === 0 ? slug : `${slug}-${index + 1}`;
    const rows = asArray(await db.FormTemplate.filter({ store_id: storeId, slug: candidate }, { limit: 1 }));
    if (!rows.length || rows[0].id === ignoreId) return candidate;
  }
  return `${slug}-${Date.now().toString(36)}`;
};

const normalizeSettings = (raw) => {
  const saved = raw && typeof raw === "object" ? raw : {};
  return {
    dedupe_days: Math.min(60, Math.max(0, round(saved.dedupe_days ?? 7))),
    min_fill_ms: Math.min(20000, Math.max(0, round(saved.min_fill_ms ?? 3000))),
    honeypot: saved.honeypot !== false,
    summary: saved.summary !== false,
    duplicate_block: saved.duplicate_block === true,
    min_quantity: Math.min(50, Math.max(0, round(saved.min_quantity ?? 0))),
    max_quantity: Math.min(50, Math.max(0, round(saved.max_quantity ?? 0))),
  };
};

export const resolveFormDefinition = (row) => {
  const definition = resolveOrderForm(row?.definition);
  return {
    form: definition,
    settings: normalizeSettings(row?.settings),
    thank_you: {
      title: row?.thank_you?.title || "تم استلام رسالتك",
      message: row?.thank_you?.message || definition.success_message,
    },
  };
};

export const listForms = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { store: null, forms: [] };
    requirePermission(access, "orders.read");
    const rows = asArray(
      await db.FormTemplate.filter({ store_id: access.store.id }, { sort: "-updated_date", limit: 60 }),
    );
    return {
      store: { id: access.store.id, name: access.store.name, slug: access.store.slug },
      forms: rows.map((row) => ({
        id: row.id,
        name: row.name || "نموذج",
        slug: row.slug || "",
        type: row.type || "order",
        description: row.description || "",
        is_active: row.is_active !== false,
        submissions_count: round(row.submissions_count),
        fields_count: asArray(row.definition?.fields).length,
        updated_date: row.updated_date || row.created_date,
      })),
    };
  });

export const getForm = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ form_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return null;
    requirePermission(access, "orders.read");
    const row = await db.FormTemplate.get(data.form_id).catch(() => null);
    if (!row || row.store_id !== access.store.id) return null;
    const { form, settings, thank_you } = resolveFormDefinition(row);
    return {
      id: row.id,
      name: row.name || "",
      slug: row.slug || "",
      type: row.type || "order",
      description: row.description || "",
      is_active: row.is_active !== false,
      product_id: row.product_id || "",
      definition: form,
      settings,
      thank_you,
      can_write: access.permissions.includes("*") || access.permissions.includes("orders.write"),
    };
  });

export const saveForm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(1).max(80),
      type: z.enum(FORM_TYPE_VALUES).optional(),
      slug: z.string().max(60).optional(),
      description: z.string().max(200).optional(),
      definition: z.record(z.string(), z.any()).optional(),
      settings: z.record(z.string(), z.any()).optional(),
      thank_you: z
        .object({ title: z.string().max(80).optional(), message: z.string().max(300).optional() })
        .optional(),
      is_active: z.boolean().optional(),
      product_id: z.string().max(64).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const existing = data.id ? await db.FormTemplate.get(data.id).catch(() => null) : null;
    if (existing && existing.store_id !== access.store.id) throw new Error("النموذج غير موجود");

    const definition = orderFormPayload(data.definition);
    const payload = {
      store_id: access.store.id,
      name: data.name.trim(),
      type: data.type || existing?.type || "order",
      slug: await uniqueSlug(db, access.store.id, data.slug || data.name, existing?.id),
      description: (data.description || "").trim(),
      definition,
      settings: normalizeSettings(data.settings ?? existing?.settings),
      thank_you: {
        title: (data.thank_you?.title || "تم استلام رسالتك").trim(),
        message: (data.thank_you?.message || definition.success_message || "").trim(),
      },
      product_id: data.product_id || "",
      is_active: data.is_active !== false,
    };

    const saved = existing
      ? await db.FormTemplate.update(existing.id, payload)
      : await db.FormTemplate.create(payload);
    return { id: saved.id, slug: saved.slug };
  });

export const duplicateForm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ form_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");
    const row = await db.FormTemplate.get(data.form_id).catch(() => null);
    if (!row || row.store_id !== access.store.id) throw new Error("النموذج غير موجود");
    const created = await db.FormTemplate.create({
      store_id: access.store.id,
      name: `${row.name || "نموذج"} (نسخة)`.slice(0, 80),
      slug: await uniqueSlug(db, access.store.id, `${row.slug || "form"}-copy`),
      type: row.type || "order",
      description: row.description || "",
      definition: row.definition || {},
      settings: row.settings || {},
      thank_you: row.thank_you || {},
      product_id: row.product_id || "",
      is_active: row.is_active !== false,
    });
    return { id: created.id };
  });

export const deleteForm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ form_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");
    const row = await db.FormTemplate.get(data.form_id).catch(() => null);
    if (!row || row.store_id !== access.store.id) throw new Error("النموذج غير موجود");
    await db.FormTemplate.delete(row.id);
    return { ok: true };
  });

const generateTestNumber = () => `TEST-${Date.now().toString().slice(-8)}`;

// A merchant-side test order: never counted in limits, statistics or pixels.
export const createTestOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ form_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");
    const row = await db.FormTemplate.get(data.form_id).catch(() => null);
    if (!row || row.store_id !== access.store.id) throw new Error("النموذج غير موجود");

    const { form } = resolveFormDefinition(row);
    const answers = form.fields
      .filter((field) => !field.system && field.enabled && field.type !== "computed")
      .map((field) => ({ key: field.key, label: field.label, value: field.default_value || "قيمة تجريبية" }));

    const order = await db.Order.create({
      store_id: access.store.id,
      order_number: generateTestNumber(),
      tracking_token: (globalThis.crypto?.randomUUID?.() || `${Date.now()}`).replace(/-/g, ""),
      customer_name: "طلب تجريبي",
      phone: "0000000000",
      wilaya_code: "",
      wilaya_name: "",
      address: "—",
      items_count: 0,
      subtotal: 0,
      total: 0,
      payment_method: "cod",
      payment_status: "unpaid",
      status: "new",
      source: "store",
      source_page: "test",
      form_id: row.id,
      form_type: row.type || "order",
      is_test: true,
      tags: ["طلب تجريبي"],
      custom_answers: answers,
      notes: "طلب تجريبي من باني النماذج",
    });
    await db.OrderStatusHistory.create({
      store_id: access.store.id,
      order_id: order.id,
      from_status: "",
      to_status: "new",
      note: "طلب تجريبي",
      changed_by: "البائع",
    });
    return { id: order.id, order_number: order.order_number };
  });

/* -------------------------------- public /f -------------------------------- */

export const getPublicForm = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const rows = asArray(await db.FormTemplate.filter({ slug: data.slug, is_active: true }, { limit: 1 }));
    const row = rows[0];
    if (!row) return null;
    const store = await db.Store.get(row.store_id).catch(() => null);
    if (!store || store.is_suspended) return null;
    const { form, settings, thank_you } = resolveFormDefinition(row);
    return {
      form_id: row.id,
      name: row.name,
      type: row.type || "order",
      definition: form,
      settings,
      thank_you,
      store: { name: store.name, slug: store.slug, logo_url: store.logo_url || "", whatsapp: store.whatsapp || "" },
    };
  });

const requestMeta = () => {
  try {
    const request = getRequest();
    const headers = request.headers;
    const ip = (headers.get("cf-connecting-ip") || headers.get("x-forwarded-for") || "").split(",")[0].trim();
    return { ip, userAgent: (headers.get("user-agent") || "").slice(0, 200) };
  } catch {
    return { ip: "", userAgent: "" };
  }
};

export const submitPublicForm = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(80),
      answers: z.array(z.object({ key: z.string().max(40), value: z.string().max(500) })).max(40).optional(),
      contact_hint: z.string().max(120).optional().nullable(),
      elapsed_ms: z.number().min(0).max(3600000).optional().nullable(),
      session_token: z.string().max(80).optional().nullable(),
      referrer: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const rows = asArray(await db.FormTemplate.filter({ slug: data.slug, is_active: true }, { limit: 1 }));
    const row = rows[0];
    if (!row) throw new Error("النموذج غير متاح");
    const { form, settings, thank_you } = resolveFormDefinition(row);
    const checked = validateAnswers(form, data.answers || []);
    if (!checked.ok) throw new Error(checked.error);

    const meta = requestMeta();
    const flags = [];
    if (settings.honeypot && String(data.contact_hint || "").trim()) flags.push("honeypot");
    if (typeof data.elapsed_ms === "number" && data.elapsed_ms < settings.min_fill_ms) flags.push("fast_fill");
    const phoneAnswer = checked.answers.find((answer) => answer.key === "cf_phone" || answer.label.includes("هاتف"));
    if (phoneAnswer && !isValidDzPhone(phoneAnswer.value)) flags.push("invalid_phone");

    const submission = await db.FormSubmission.create({
      store_id: row.store_id,
      form_id: row.id,
      form_name: row.name || "",
      form_type: row.type || "contact",
      customer_name: checked.answers.find((answer) => answer.label.includes("اسم"))?.value || "",
      phone: phoneAnswer?.value || "",
      answers: checked.answers,
      status: flags.length ? "held" : "new",
      spam_flags: flags,
      ip_address: meta.ip,
      user_agent: meta.userAgent,
      referrer: (data.referrer || "").slice(0, 300),
      fill_ms: round(data.elapsed_ms),
    });

    await db.FormTemplate.update(row.id, { submissions_count: round(row.submissions_count) + 1 }).catch(() => null);

    if (flags.length) {
      await db.Notification.create({
        store_id: row.store_id,
        title: "رد مشبوه على نموذج",
        message: `النموذج «${row.name}» استلم رداً مشبوهاً (${flags.join("، ")})`,
        type: "system",
        is_read: false,
        link: "/forms",
      }).catch(() => null);
    }

    base44.analytics.track({ eventName: "form_submitted" });
    return { id: submission.id, held: flags.length > 0, thank_you };
  });