import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const text = (value, max) => String(value || "").trim().slice(0, max);

export const thankYouDefaults = (storeName) => ({
  is_enabled: true,
  badge_text: "تم تسجيل الطلب",
  title: "شكراً لك، طلبك وصلنا",
  message: `فريق ${storeName || "المتجر"} سيتصل بك لتأكيد الطلب قبل الإرسال. الدفع عند الاستلام.`,
  image_url: "",
  next_step_text: "سنتصل بك خلال ساعات العمل لتأكيد العنوان، ثم نرسل الطلب مع شركة التوصيل.",
  cta_label: "متابعة التسوق",
  cta_url: "",
  show_order_number: true,
  show_summary: true,
});

export const getThankYou = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    requirePermission(access, "store.manage");
    const db = base44.asServiceRole.entities;
    const rows = asArray(await db.StoreThankYou.filter({ store_id: access.store.id }, { limit: 1 }));
    const saved = rows[0] || {};
    return {
      store: {
        name: access.store.name,
        slug: access.store.slug,
        template: access.store.template || "",
        phone: access.store.phone || "",
        primary_color: access.store.primary_color || "",
      },
      config: { ...thankYouDefaults(access.store.name), ...saved },
      saved: rows.length > 0,
    };
  });

export const saveThankYou = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      is_enabled: z.boolean().default(true),
      badge_text: z.string().max(40).optional().default(""),
      title: z.string().min(2).max(90),
      message: z.string().max(400).optional().default(""),
      image_url: z.string().max(500).optional().default(""),
      next_step_text: z.string().max(400).optional().default(""),
      cta_label: z.string().max(40).optional().default(""),
      cta_url: z.string().max(300).optional().default(""),
      show_order_number: z.boolean().default(true),
      show_summary: z.boolean().default(true),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    requirePermission(access, "store.manage");
    const db = base44.asServiceRole.entities;

    const patch = {
      is_enabled: data.is_enabled,
      badge_text: text(data.badge_text, 40),
      title: text(data.title, 90),
      message: text(data.message, 400),
      image_url: text(data.image_url, 500),
      next_step_text: text(data.next_step_text, 400),
      cta_label: text(data.cta_label, 40),
      cta_url: text(data.cta_url, 300),
      show_order_number: data.show_order_number,
      show_summary: data.show_summary,
    };

    const rows = asArray(await db.StoreThankYou.filter({ store_id: access.store.id }, { limit: 1 }));
    if (rows[0]) {
      await db.StoreThankYou.update(rows[0].id, patch);
    } else {
      await db.StoreThankYou.create({ store_id: access.store.id, ...patch });
    }
    return { saved: true };
  });