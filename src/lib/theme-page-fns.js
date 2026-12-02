import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  MAX_SECTIONS_PER_PAGE,
  definitionsFor,
  landingDefaultDocument,
  resolveDocument,
  sanitizeSection,
} from "@/lib/theme-sections";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function requireOwnerStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const SurfaceInput = z.enum(["home", "product", "landing"]);

const pageQuery = (storeId, surface, targetId) =>
  surface === "home" ? { store_id: storeId, surface } : { store_id: storeId, surface, target_id: targetId };

const storeSummary = (store) => ({
  id: store.id,
  name: store.name,
  slug: store.slug,
  description: store.description || "",
  logo_url: store.logo_url || "",
  banner_url: store.banner_url || "",
  phone: store.phone || "",
  whatsapp: store.whatsapp || "",
  wilaya_name: store.wilaya_name || "",
  theme: store.theme || "",
  template: store.template || "",
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  font_family: store.font_family || "",
  card_layout: store.card_layout || "",
  button_shape: store.button_shape || "auto",
  corner_style: store.corner_style || "auto",
  section_spacing: store.section_spacing || "comfortable",
  header_style: store.header_style || "auto",
  announcement_enabled: store.announcement_enabled === true,
  announcement_text: store.announcement_text || "",
  appearance: store.appearance || {},
  default_delivery_fee: round(store.default_delivery_fee),
  free_delivery_threshold: round(store.free_delivery_threshold),
  featured_product_ids: store.featured_product_ids || [],
});

// لقطة الهوية البصرية تُحفظ مع كل إصدار حتى يمكن استرجاعها مع الصفحة.
const themeTokens = (store) => ({
  template: store.template || "",
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  font_family: store.font_family || "",
  corner_style: store.corner_style || "",
  section_spacing: store.section_spacing || "",
});

const versionRow = (version) => ({
  id: version.id,
  label: version.label || "",
  surface: version.surface,
  target_label: version.target_label || "",
  sections_count: round(version.sections_count),
  published_at: version.published_at || version.created_date,
  created_by_name: version.created_by_name || "",
});

export const getPageStudio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ surface: SurfaceInput.optional(), targetId: z.string().max(64).optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const surface = data?.surface || "home";

    const [products, categories, landings, funnels, campaigns] = await Promise.all([
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 50 }),
      db.ProductCategory.filter({ store_id: store.id }, { sort: "sort_order", limit: 50 }),
      surface === "landing"
        ? db.ProductLanding.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 })
        : Promise.resolve([]),
      surface === "landing"
        ? db.Funnel.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 })
        : Promise.resolve([]),
      surface === "landing"
        ? db.MessageCampaign.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 })
        : Promise.resolve([]),
    ]);

    const productList = asArray(products);
    const landingList = asArray(landings);

    let targets = [];
    let targetId = "";
    let targetLabel = "";
    let preview = {};

    if (surface === "product") {
      targets = productList.map((product) => ({
        id: product.id,
        name: product.name,
        image: product.images?.[0] || "",
      }));
      targetId = targets.some((item) => item.id === data?.targetId) ? data.targetId : targets[0]?.id || "";
      const product = productList.find((item) => item.id === targetId) || null;
      targetLabel = product?.name || "";

      if (product) {
        const [variants, reviews] = await Promise.all([
          db.ProductVariant.filter({ product_id: product.id }),
          db.ProductReview.filter({ product_id: product.id, is_approved: true }, { sort: "-created_date", limit: 30 }),
        ]);
        const reviewList = asArray(reviews);
        preview = {
          product,
          variants: asArray(variants),
          reviews: reviewList,
          rating_average: reviewList.length
            ? Math.round((reviewList.reduce((sum, review) => sum + round(review.rating), 0) / reviewList.length) * 10) / 10
            : 0,
          rating_count: reviewList.length,
        };
      }
    } else if (surface === "landing") {
      targets = landingList.map((landing) => ({
        id: landing.id,
        name: landing.headline || landing.product_name || landing.slug,
        image: (landing.images || [])[0] || "",
        slug: landing.slug || "",
      }));
      targetId = targets.some((item) => item.id === data?.targetId) ? data.targetId : targets[0]?.id || "";
      const landing = landingList.find((item) => item.id === targetId) || null;
      targetLabel = landing?.headline || landing?.product_name || "";

      if (landing) {
        const product = await db.Product.get(landing.product_id).catch(() => null);
        preview = { landing, product };
      }
    }

    const pages =
      targetId || surface === "home"
        ? asArray(await db.ThemePage.filter(pageQuery(store.id, surface, targetId), { limit: 1 }))
        : [];
    const page = pages[0] || null;
    const saved = page?.document || null;
    const draft = page?.draft_document?.sections ? resolveDocument(page.draft_document, surface, store.template || "dawn") : null;

    const baseSections = saved
      ? resolveDocument(saved, surface, store.template || "dawn")
      : surface === "landing" && preview.landing
        ? landingDefaultDocument(preview.landing, preview.landing.design)
        : resolveDocument(null, surface, store.template || "dawn");

    const versions =
      targetId || surface === "home"
        ? asArray(
            await db.ThemeVersion.filter(pageQuery(store.id, surface, targetId), { sort: "-created_date", limit: 8 }),
          )
        : [];

    return {
      surface,
      targetId,
      targetLabel,
      targets,
      store: storeSummary(store),
      sections: draft || baseSections,
      publishedSections: baseSections,
      hasDraft: Boolean(draft),
      draftUpdatedAt: page?.draft_updated_at || "",
      versions: versions.map(versionRow),
      definitions: definitionsFor(surface),
      products: productList,
      categories: asArray(categories).map((category) => ({ id: category.id, name: category.name })),
      funnels: asArray(funnels).map((funnel) => ({
        id: funnel.id,
        name: funnel.name || funnel.slug || "",
        status: funnel.status || "draft",
      })),
      campaigns: asArray(campaigns).map((campaign) => ({
        id: campaign.id,
        name: campaign.name || campaign.title || campaign.channel || campaign.id,
      })),
      preview,
      seo: page?.seo || {},
      pageSlug:
        surface === "home"
          ? store.slug || ""
          : surface === "product"
            ? preview.product?.slug || ""
            : preview.landing?.slug || "",
    };
  });

const SectionInput = z.object({
  id: z.string().max(40).optional(),
  type: z.string().max(40),
  values: z.record(z.string(), z.unknown()).optional(),
  style: z.record(z.string(), z.unknown()).optional(),
  hidden: z.boolean().optional(),
});

const SectionsInput = z.array(SectionInput).max(MAX_SECTIONS_PER_PAGE);

async function requireTargetOwner(db, store, surface, targetId) {
  if (surface === "home") return "";
  if (!targetId) throw new Error("اختر الصفحة التي تريد تعديلها");
  const rows =
    surface === "product"
      ? asArray(await db.Product.filter({ id: targetId, store_id: store.id }, { limit: 1 }))
      : asArray(await db.ProductLanding.filter({ id: targetId, store_id: store.id }, { limit: 1 }));
  if (!rows.length) throw new Error("هذه الصفحة غير مرتبطة بمتجرك");
  return targetId;
}

const cleanSections = (surface, sections) => {
  const allowed = new Set(definitionsFor(surface).map((definition) => definition.type));
  return sections.map(sanitizeSection).filter((section) => section && allowed.has(section.type));
};

// حفظ تلقائي للمسودة: لا يظهر للزبائن ولا ينشئ إصداراً.
export const savePageDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ surface: SurfaceInput, targetId: z.string().max(64).optional(), sections: SectionsInput }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const surface = data.surface;
    const targetId = await requireTargetOwner(db, store, surface, data.targetId || "");
    const sections = cleanSections(surface, data.sections);
    if (!sections.length) throw new Error("أضف قسماً واحداً على الأقل قبل الحفظ");

    const payload = {
      store_id: store.id,
      surface,
      target_id: targetId,
      draft_document: { version: 1, sections },
      draft_updated_at: new Date().toISOString(),
      updated_by_name: context.user.full_name || context.user.email || "",
    };

    const existing = asArray(await db.ThemePage.filter(pageQuery(store.id, surface, targetId), { limit: 1 }))[0];
    if (existing) await db.ThemePage.update(existing.id, payload);
    else await db.ThemePage.create(payload);

    return { ok: true, sections, savedAt: payload.draft_updated_at };
  });

// النشر بوابة منفصلة: يحوّل المسودة إلى المستند الحقيقي ويحفظ إصداراً.
export const publishPageDocument = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      surface: SurfaceInput,
      targetId: z.string().max(64).optional(),
      sections: SectionsInput.optional(),
      label: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const surface = data.surface;
    const targetId = await requireTargetOwner(db, store, surface, data.targetId || "");

    const existing = asArray(await db.ThemePage.filter(pageQuery(store.id, surface, targetId), { limit: 1 }))[0];
    const source = data.sections?.length ? data.sections : existing?.draft_document?.sections || [];
    const sections = cleanSections(surface, source);
    if (!sections.length) throw new Error("لا توجد تغييرات لنشرها");

    const payload = {
      store_id: store.id,
      surface,
      target_id: targetId,
      document: { version: 1, sections },
      draft_document: {},
      draft_updated_at: "",
      updated_by_name: context.user.full_name || context.user.email || "",
    };

    if (existing) await db.ThemePage.update(existing.id, payload);
    else await db.ThemePage.create(payload);

    const count = asArray(await db.ThemeVersion.filter(pageQuery(store.id, surface, targetId), { limit: 50 })).length;
    const targetLabel =
      surface === "product"
        ? asArray(await db.Product.filter({ id: targetId, store_id: store.id }, { limit: 1 }))[0]?.name || ""
        : surface === "landing"
          ? asArray(await db.ProductLanding.filter({ id: targetId, store_id: store.id }, { limit: 1 }))[0]?.headline || ""
          : "الصفحة الرئيسية";

    const version = await db.ThemeVersion.create({
      store_id: store.id,
      surface,
      target_id: targetId,
      target_label: targetLabel,
      label: data.label || `نسخة ${count + 1}`,
      sections_count: sections.length,
      document: { version: 1, sections },
      tokens: themeTokens(store),
      created_by_name: context.user.full_name || context.user.email || "",
      published_at: new Date().toISOString(),
    });

    await db.Store.update(store.id, { theme_updated_at: new Date().toISOString() });
    return { ok: true, sections, version: versionRow(version) };
  });

const cleanSeoText = (value, max) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
const slugPattern = /^[a-z0-9][a-z0-9-]{0,150}$/;

// SEO لكل صفحة: العنوان، الوصف، صورة المشاركة، والرابط المختصر.
export const savePageSeo = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      surface: SurfaceInput,
      targetId: z.string().max(64).optional(),
      title: z.string().max(70).optional(),
      description: z.string().max(160).optional(),
      image: z.string().max(700).optional(),
      slug: z.string().max(160).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const surface = data.surface;
    const targetId = await requireTargetOwner(db, store, surface, data.targetId || "");

    const image = String(data.image || "").trim();
    const seo = {
      title: cleanSeoText(data.title, 70),
      description: cleanSeoText(data.description, 160),
      image: /^(https?:\/\/|\/)[^\s"'<>]*$/i.test(image) ? image.slice(0, 700) : "",
    };

    let slug = surface === "home" ? store.slug || "" : "";
    const requested = String(data.slug || "").trim().toLowerCase();
    if (surface !== "home" && requested) {
      if (!slugPattern.test(requested)) throw new Error("الرابط المختصر يقبل الحروف اللاتينية والأرقام والشرطة فقط");
      const rows =
        surface === "landing"
          ? asArray(await db.ProductLanding.filter({ slug: requested }, { limit: 5 }))
          : asArray(await db.Product.filter({ slug: requested }, { limit: 5 }));
      if (rows.some((row) => row.id !== targetId)) throw new Error("هذا الرابط مستخدم في صفحة أخرى");
      if (surface === "landing") await db.ProductLanding.update(targetId, { slug: requested });
      else await db.Product.update(targetId, { slug: requested });
      slug = requested;
    } else if (surface === "landing") {
      slug = asArray(await db.ProductLanding.filter({ id: targetId, store_id: store.id }, { limit: 1 }))[0]?.slug || "";
    } else if (surface === "product") {
      slug = asArray(await db.Product.filter({ id: targetId, store_id: store.id }, { limit: 1 }))[0]?.slug || "";
    }

    const existing = asArray(await db.ThemePage.filter(pageQuery(store.id, surface, targetId), { limit: 1 }))[0];
    if (existing) await db.ThemePage.update(existing.id, { seo });
    else await db.ThemePage.create({ store_id: store.id, surface, target_id: targetId, seo });

    return { ok: true, seo, slug };
  });

export const getThemeVersion = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const version = asArray(await db.ThemeVersion.filter({ id: data.id, store_id: store.id }, { limit: 1 }))[0];
    if (!version) throw new Error("هذه النسخة غير موجودة");
    return {
      ...versionRow(version),
      sections: resolveDocument(version.document, version.surface, store.template || "dawn"),
      tokens: version.tokens || {},
    };
  });

export const restoreThemeVersion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const version = asArray(await db.ThemeVersion.filter({ id: data.id, store_id: store.id }, { limit: 1 }))[0];
    if (!version) throw new Error("هذه النسخة غير موجودة");

    const sections = cleanSections(version.surface, version.document?.sections || []);
    if (!sections.length) throw new Error("النسخة لا تحتوي أقساماً صالحة");

    const payload = {
      store_id: store.id,
      surface: version.surface,
      target_id: version.target_id || "",
      document: { version: 1, sections },
      draft_document: {},
      draft_updated_at: "",
      updated_by_name: context.user.full_name || context.user.email || "",
    };

    const existing = asArray(
      await db.ThemePage.filter(pageQuery(store.id, version.surface, version.target_id || ""), { limit: 1 }),
    )[0];
    if (existing) await db.ThemePage.update(existing.id, payload);
    else await db.ThemePage.create(payload);

    const tokens = version.tokens || {};
    const storePatch = {};
    ["template", "primary_color", "secondary_color", "background_color", "font_family", "corner_style", "section_spacing"].forEach(
      (key) => {
        if (tokens[key]) storePatch[key] = tokens[key];
      },
    );
    if (Object.keys(storePatch).length) await db.Store.update(store.id, storePatch);

    await db.Store.update(store.id, { theme_updated_at: new Date().toISOString() });
    return { ok: true, surface: version.surface, targetId: version.target_id || "", sections };
  });

export const resetPageDocument = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ surface: SurfaceInput, targetId: z.string().max(64).optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const surface = data.surface;
    const targetId = await requireTargetOwner(db, store, surface, data.targetId || "");

    const existing = asArray(await db.ThemePage.filter(pageQuery(store.id, surface, targetId), { limit: 1 }))[0];
    if (existing) await db.ThemePage.delete(existing.id);

    if (surface === "landing" && targetId) {
      const landing = asArray(await db.ProductLanding.filter({ id: targetId, store_id: store.id }, { limit: 1 }))[0];
      return { ok: true, sections: landingDefaultDocument(landing, landing?.design) };
    }

    return { ok: true, sections: resolveDocument(null, surface, store.template || "dawn") };
  });