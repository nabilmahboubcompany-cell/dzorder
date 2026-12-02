import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { orderFormPayload, resolveOrderForm } from "@/lib/landing-form";
import { LANDING_DESIGN_VALUES, resolveLandingDesign } from "@/lib/landing-designs";
import { sanitizeBlocks } from "@/lib/landing-blocks";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { landingValidationMessage, validateLandingForPublish } from "@/lib/landing-validation";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function requireLandingStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "products.write");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const landingSlug = (store, product) => `${store.slug}-${product.slug}`.slice(0, 160);

const uniqueLandingSlug = async (db, store, product, excludeId = "") => {
  const base = landingSlug(store, product);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = (attempt === 0 ? base : `${base}-${attempt + 1}`).slice(0, 160);
    const taken = asArray(await db.ProductLanding.filter({ slug: candidate }, { limit: 1 }));
    if (!taken.length || taken[0].id === excludeId) return candidate;
  }
  return `${base}-${Date.now().toString(36).slice(-4)}`.slice(0, 160);
};

const landingPayload = (landing) => ({
  id: landing.id,
  slug: landing.slug,
  title: landing.title || landing.headline || "",
  is_default: landing.is_default === true,
  publish_status: landing.publish_status || (landing.is_published === false ? "draft" : "published"),
  headline: landing.headline || "",
  subheadline: landing.subheadline || "",
  description: landing.description || "",
  blocks: sanitizeBlocks(landing.blocks),
  images: landing.images || [],
  benefits: landing.benefits || [],
  faq: (landing.faq || []).map((item) => ({ question: item?.question || "", answer: item?.answer || "" })),
  cta_text: landing.cta_text || "اطلب الآن",
  guarantee_text: landing.guarantee_text || "",
  delivery_text: landing.delivery_text || "",
  design: resolveLandingDesign(landing.design).value,
  seo_title: landing.seo_title || "",
  seo_description: landing.seo_description || "",
  order_form: resolveOrderForm(landing.form),
  form_id: landing.form_id || "",
  order_bump: {
    enabled: landing.order_bump?.enabled === true,
    product_id: landing.order_bump?.product_id || "",
    title: landing.order_bump?.title || "",
    price: round(landing.order_bump?.price) || 0,
  },
  order_upsell: {
    enabled: landing.order_upsell?.enabled === true,
    product_id: landing.order_upsell?.product_id || "",
    title: landing.order_upsell?.title || "",
    note: landing.order_upsell?.note || "",
    cta_text: landing.order_upsell?.cta_text || "",
    price: round(landing.order_upsell?.price) || 0,
  },
  is_published: landing.is_published !== false,
});

export const listLandingPages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireLandingStudio(context);
    const [products, landings] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { sort: "-created_date", limit: 100 }),
      db.ProductLanding.filter({ store_id: store.id }, { limit: 100 }),
    ]);
    const byProduct = new Map();
    const counts = new Map();
    for (const row of asArray(landings)) {
      counts.set(row.product_id, (counts.get(row.product_id) || 0) + 1);
      const current = byProduct.get(row.product_id);
      if (!current || (row.is_default === true && current.is_default !== true)) {
        byProduct.set(row.product_id, row);
      }
    }

    return {
      storeSlug: store.slug,
      items: asArray(products).map((product) => {
        const landing = byProduct.get(product.id);
        return {
          id: product.id,
          name: product.name,
          price: round(product.price),
          image_url: product.images?.[0] || "",
          is_active: product.is_active !== false,
          landing: landing
            ? {
                id: landing.id,
                slug: landing.slug,
                count: counts.get(product.id) || 1,
                is_published: landing.is_published !== false,
                design: resolveLandingDesign(landing.design).value,
              }
            : null,
        };
      }),
    };
  });

export const getLandingEditor = createServerFn({ method: "GET" })
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      landing_id: z.string().max(64).optional().nullable(),
    }),
  )
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const all = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: product.id }, { limit: 30 }),
    );
    const existing = data.landing_id
      ? all.find((row) => row.id === data.landing_id) || null
      : all.find((row) => row.is_default === true) || all[0] || null;

    // منتجات تصلح عرضاً إضافياً داخل الفورم: بلا مقاسات، ومختلفة عن المنتج نفسه.
    const bumpProducts = asArray(
      await db.Product.filter({ store_id: store.id, is_active: true }, { sort: "name", limit: 100 }),
    )
      .filter((row) => row.id !== product.id && !row.has_variants)
      .map((row) => ({ id: row.id, name: row.name, price: round(row.price), image: row.images?.[0] || "" }));

    return {
      storeSlug: store.slug,
      products: bumpProducts,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: round(product.price),
        images: product.images || [],
        short_description: product.short_description || "",
        description: product.description || "",
        has_variants: !!product.has_variants,
      },
      landing: existing ? landingPayload(existing) : null,
      landings: all.map((row) => ({
        id: row.id,
        title: row.title || row.headline || product.name,
        slug: row.slug,
        is_default: row.is_default === true,
        publish_status: row.publish_status || (row.is_published === false ? "draft" : "published"),
      })),
    };
  });

export const listProductLandings = createServerFn({ method: "GET" })
  .validator(z.object({ product_id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");
    const rows = asArray(
      await db.ProductLanding.filter(
        { store_id: store.id, product_id: product.id },
        { sort: "created_date", limit: 30 },
      ),
    );
    return {
      storeSlug: store.slug,
      product: { id: product.id, name: product.name, slug: product.slug },
      items: rows.map((row) => ({
        id: row.id,
        title: row.title || row.headline || product.name,
        slug: row.slug,
        is_default: row.is_default === true,
        is_published: row.is_published !== false,
        publish_status: row.publish_status || (row.is_published === false ? "draft" : "published"),
      })),
    };
  });

export const createProductLanding = createServerFn({ method: "POST" })
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      title: z.string().max(80).optional().default(""),
    }),
  )
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    await assertPlanFeature(db, store.id, "landing");
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    await assertPlanCapacity(db, store.id, {
      featureKey: "landing", entityName: "ProductLanding", limitKey: "max_landing_pages", label: "صفحة هبوط",
    });

    const existing = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: product.id }, { limit: 30 }),
    );
    const slug = await uniqueLandingSlug(db, store, product);
    const created = await db.ProductLanding.create({
      store_id: store.id,
      product_id: product.id,
      product_name: product.name,
      title: (data.title || `صفحة ${product.name}`).trim().slice(0, 80),
      slug,
      headline: product.name,
      subheadline: product.short_description || "",
      images: (product.images || []).slice(0, 8),
      cta_text: "اطلب الآن",
      is_default: existing.length === 0,
      is_published: false,
      publish_status: "draft",
      design: "classic",
    });
    return { id: created.id, slug };
  });

export const setDefaultProductLanding = createServerFn({ method: "POST" })
  .validator(z.object({ product_id: z.string().min(1).max(64), landing_id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const rows = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: data.product_id }, { limit: 30 }),
    );
    if (!rows.some((row) => row.id === data.landing_id)) throw new Error("الصفحة غير موجودة");
    await db.ProductLanding.bulkUpdate(
      rows.map((row) => ({ id: row.id, is_default: row.id === data.landing_id })),
    );
    return { ok: true };
  });

export const deleteProductLanding = createServerFn({ method: "POST" })
  .validator(z.object({ landing_id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const landing = await db.ProductLanding.get(data.landing_id).catch(() => null);
    if (!landing || landing.store_id !== store.id) throw new Error("الصفحة غير موجودة");
    await db.ProductLanding.delete(landing.id);
    return { ok: true };
  });

export const saveLanding = createServerFn({ method: "POST" })
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      landing_id: z.string().max(64).optional().nullable(),
      headline: z.string().max(120).optional(),
      subheadline: z.string().max(200).optional(),
      description: z.string().max(3000).optional(),
      blocks: z.array(z.any()).max(24).optional(),
      images: z.array(z.string().max(600)).max(8).optional(),
      benefits: z.array(z.string().max(160)).max(8).optional(),
      faq: z
        .array(z.object({ question: z.string().max(160), answer: z.string().max(800) }))
        .max(8)
        .optional(),
      cta_text: z.string().max(40).optional(),
      guarantee_text: z.string().max(200).optional(),
      delivery_text: z.string().max(200).optional(),
      // تعريف الفورم يُطبَّع ويُنقّى بالكامل في orderFormPayload؛ نقبل الشكل الكامل
      // هنا حتى لا تُفقد خصائص الحقول المتقدمة (الشرط، التحقق، الحدود).
      order_form: z.record(z.string(), z.any()).optional(),
      form_id: z.string().max(64).optional().nullable(),
      order_bump: z
        .object({
          enabled: z.boolean().optional(),
          product_id: z.string().max(64).optional(),
          title: z.string().max(90).optional(),
          price: z.number().min(0).max(1000000).optional(),
        })
        .optional(),
      order_upsell: z
        .object({
          enabled: z.boolean().optional(),
          product_id: z.string().max(64).optional(),
          title: z.string().max(90).optional(),
          note: z.string().max(160).optional(),
          cta_text: z.string().max(40).optional(),
          price: z.number().min(0).max(1000000).optional(),
        })
        .optional(),
      is_published: z.boolean().optional(),
      design: z.enum(LANDING_DESIGN_VALUES).optional(),
      seo_title: z.string().max(70).optional(),
      seo_description: z.string().max(180).optional(),
    }),
  )
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    await assertPlanFeature(db, store.id, "landing");

    const allLandings = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: product.id }, { limit: 30 }),
    );
    const existing = data.landing_id
      ? allLandings.find((row) => row.id === data.landing_id) || null
      : allLandings.find((row) => row.is_default === true) || allLandings[0] || null;
    if (data.landing_id && !existing) throw new Error("الصفحة غير موجودة");

    const blocks = data.blocks === undefined ? sanitizeBlocks(existing?.blocks) : sanitizeBlocks(data.blocks);
    const headingBlock = blocks.find((block) => block.type === "heading");
    const blockImages = blocks.find((block) => block.type === "images")?.values?.images || [];

    // العرض الإضافي: المنتج يُتحقق من المتجر، والسعر يُحفظ على الصفحة لا في الفورم.
    let orderBump = existing?.order_bump || { enabled: false, product_id: "", title: "", price: 0 };
    if (data.order_bump) {
      orderBump = { enabled: false, product_id: "", title: "", price: 0 };
      if (data.order_bump.enabled && data.order_bump.product_id) {
        const bumpProduct = await db.Product.get(data.order_bump.product_id).catch(() => null);
        if (bumpProduct && bumpProduct.store_id === store.id && bumpProduct.is_active && !bumpProduct.has_variants) {
          orderBump = {
            enabled: true,
            product_id: bumpProduct.id,
            title: (data.order_bump.title || "").trim().slice(0, 90),
            price: round(data.order_bump.price) > 0 ? round(data.order_bump.price) : round(bumpProduct.price),
          };
        }
      }
    }

    // عرض ما بعد الطلب: نفس تحقق العرض الإضافي، ومنتج مختلف عن المنتج الأساسي.
    let orderUpsell = existing?.order_upsell || {
      enabled: false, product_id: "", title: "", note: "", cta_text: "", price: 0,
    };
    if (data.order_upsell) {
      orderUpsell = { enabled: false, product_id: "", title: "", note: "", cta_text: "", price: 0 };
      if (data.order_upsell.enabled && data.order_upsell.product_id) {
        const upsellProduct = await db.Product.get(data.order_upsell.product_id).catch(() => null);
        if (
          upsellProduct &&
          upsellProduct.store_id === store.id &&
          upsellProduct.is_active &&
          !upsellProduct.has_variants &&
          upsellProduct.id !== product.id
        ) {
          orderUpsell = {
            enabled: true,
            product_id: upsellProduct.id,
            title: (data.order_upsell.title || "").trim().slice(0, 90),
            note: (data.order_upsell.note || "").trim().slice(0, 160),
            cta_text: (data.order_upsell.cta_text || "").trim().slice(0, 40),
            price: round(data.order_upsell.price) > 0 ? round(data.order_upsell.price) : round(upsellProduct.price),
          };
        }
      }
    }

    const payload = {
      store_id: store.id,
      product_id: product.id,
      product_name: product.name,
      slug: existing?.slug || (await uniqueLandingSlug(db, store, product)),
      headline: (data.headline || headingBlock?.values?.title || product.name).trim(),
      subheadline: (data.subheadline || headingBlock?.values?.subtitle || product.short_description || "").trim(),
      description: (data.description || "").trim(),
      blocks,
      // صورة المشاركة (OG) تأتي من أول بلوك صور إن لم تُرسل صور منفصلة.
      images: (data.images?.length ? data.images : blockImages).filter(Boolean).slice(0, 8),
      benefits: (data.benefits || []).map((item) => item.trim()).filter(Boolean).slice(0, 8),
      faq: (data.faq || [])
        .filter((item) => item.question.trim() && item.answer.trim())
        .map((item) => ({ question: item.question.trim(), answer: item.answer.trim() }))
        .slice(0, 8),
      cta_text: (data.cta_text || "اطلب الآن").trim(),
      guarantee_text: (data.guarantee_text || "").trim(),
      delivery_text: (data.delivery_text || "").trim(),
      form: orderFormPayload(data.order_form),
      form_id: data.form_id || "",
      order_bump: orderBump,
      order_upsell: orderUpsell,
      design: data.design || existing?.design || "classic",
      seo_title: (data.seo_title || "").trim().slice(0, 70),
      seo_description: (data.seo_description || "").trim().slice(0, 180),
      // حالة النشر تُدار من لوحة النشر في المحرر؛ تحرير المحتوى لا يعيد نشر مسودة.
      ...(existing?.publish_status
        ? { publish_status: existing.publish_status, is_published: existing.is_published !== false }
        : { is_published: data.is_published !== false }),
    };

    if (existing) {
      await db.ProductLanding.update(existing.id, payload);
      // A new design rebuilds the page's composition: drop the saved section
      // document so the design's order applies instead of the old one.
      if (data.design && data.design !== (existing.design || "classic")) {
        const pages = asArray(
          await db.ThemePage.filter({ store_id: store.id, surface: "landing", target_id: existing.id }, { limit: 1 }),
        );
        if (pages[0]) await db.ThemePage.delete(pages[0].id);
      }
      return { ok: true, slug: payload.slug, created: false };
    }

    await assertPlanCapacity(db, store.id, {
      featureKey: "landing", entityName: "ProductLanding", limitKey: "max_landing_pages", label: "صفحة هبوط",
    });
    const created = await db.ProductLanding.create({
      ...payload,
      title: `صفحة ${product.name}`.slice(0, 80),
      is_default: allLandings.length === 0,
    });
    return { ok: true, slug: payload.slug, created: true, id: created.id };
  });

// النشر وSEO لكل صفحة: الرابط، الحالة، الجدولة، ربط الصفحة بخط مسار أو حملة.
export const saveLandingPublishing = createServerFn({ method: "POST" })
  .validator(
    z.object({
      landing_id: z.string().min(1).max(64),
      slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
      publish_status: z.enum(["draft", "published", "scheduled"]),
      publish_at: z.string().max(40).optional().default(""),
      funnel_id: z.string().max(64).optional().default(""),
      campaign_id: z.string().max(64).optional().default(""),
      seo_title: z.string().max(70).optional().default(""),
      seo_description: z.string().max(180).optional().default(""),
      share_image: z.string().max(600).optional().default(""),
    }),
  )
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const landing = await db.ProductLanding.get(data.landing_id).catch(() => null);
    if (!landing || landing.store_id !== store.id) throw new Error("الصفحة غير موجودة");

    let slug = landing.slug;
    if (data.slug && data.slug !== landing.slug) {
      const taken = asArray(await db.ProductLanding.filter({ slug: data.slug }, { limit: 1 })).length;
      if (taken) throw new Error("هذا الرابط مستخدم بالفعل، اختر رابطاً آخر");
      slug = data.slug;
    }

    let publishAt = "";
    if (data.publish_status === "scheduled") {
      const time = new Date(data.publish_at).getTime();
      if (!Number.isFinite(time)) throw new Error("حدد وقت النشر المجدول");
      if (time <= Date.now()) throw new Error("وقت الجدولة يجب أن يكون في المستقبل");
      publishAt = new Date(time).toISOString();
    }

    let funnelId = "";
    if (data.funnel_id) {
      const funnel = await db.Funnel.get(data.funnel_id).catch(() => null);
      if (!funnel || funnel.store_id !== store.id) throw new Error("خط المسار غير موجود");
      funnelId = funnel.id;
    }

    let campaignId = "";
    if (data.campaign_id) {
      const campaign = await db.MessageCampaign.get(data.campaign_id).catch(() => null);
      if (campaign && campaign.store_id === store.id) campaignId = campaign.id;
    }

    // لا نشر ولا جدولة لصفحة بلا عنوان/وصف أو بنص تجريبي واضح.
    if (data.publish_status !== "draft") {
      const product = await db.Product.get(landing.product_id).catch(() => null);
      const invalid = validateLandingForPublish(landing, product);
      if (invalid) throw new Error(landingValidationMessage(invalid));
    }

    const shareImage = /^(https?:\/\/|\/)/i.test(data.share_image || "") ? data.share_image : "";
    const patch = {
      slug,
      publish_status: data.publish_status,
      publish_at: publishAt,
      funnel_id: funnelId,
      campaign_id: campaignId,
      seo_title: (data.seo_title || "").trim(),
      seo_description: (data.seo_description || "").trim(),
      share_image: shareImage,
      is_published: data.publish_status !== "draft",
    };
    await db.ProductLanding.update(landing.id, patch);
    return { ok: true, ...patch };
  });

export const deleteLanding = createServerFn({ method: "POST" })
  .validator(z.object({ product_id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const rows = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: data.product_id }, { limit: 1 }),
    );
    if (rows[0]) await db.ProductLanding.delete(rows[0].id);
    return { ok: true };
  });

export const setLandingPublished = createServerFn({ method: "POST" })
  .validator(z.object({ product_id: z.string().min(1).max(64), is_published: z.boolean() }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireLandingStudio(context);
    const rows = asArray(
      await db.ProductLanding.filter({ store_id: store.id, product_id: data.product_id }, { limit: 1 }),
    );
    if (!rows[0]) throw new Error("لا توجد صفحة هبوط لهذا المنتج");
    if (data.is_published) {
      const product = await db.Product.get(rows[0].product_id).catch(() => null);
      const invalid = validateLandingForPublish(rows[0], product);
      if (invalid) throw new Error(landingValidationMessage(invalid));
    }
    await db.ProductLanding.update(rows[0].id, { is_published: data.is_published });
    return { ok: true, is_published: data.is_published };
  });