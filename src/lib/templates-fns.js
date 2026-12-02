import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { logAudit } from "@/lib/audit";
import {
  MAX_SECTIONS_PER_PAGE,
  SECTION_DEFINITIONS,
  SURFACE_LABELS,
  createSection,
  defaultDocument,
  resolveDocument,
  sectionDefinition,
} from "@/lib/theme-sections";
import { STORE_TEMPLATES, TEMPLATE_VALUES } from "@/lib/store-templates";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const SurfaceInput = z.enum(["home", "product", "landing"]);
const HEX = /^#[0-9a-fA-F]{6}$/;
const cleanColor = (value) => (HEX.test(String(value || "")) ? String(value) : "");

async function studioContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { db: base44.asServiceRole.entities, access, store: access.store };
}

const pageQuery = (storeId, surface) => ({ store_id: storeId, surface });

async function loadPage(db, storeId, surface) {
  const rows = asArray(await db.ThemePage.filter(pageQuery(storeId, surface), { limit: 1 }));
  return rows[0] || null;
}

async function writeDocument(db, store, surface, sections, extra = {}) {
  const page = await loadPage(db, store.id, surface);
  const document = { version: 1, sections };
  const patch = { document, draft_document: document, draft_updated_at: new Date().toISOString(), ...extra };
  if (page) {
    await db.ThemePage.update(page.id, patch);
  } else {
    await db.ThemePage.create({ store_id: store.id, surface, target_id: "", ...patch });
  }
  await db.Store.update(store.id, { theme_updated_at: new Date().toISOString() });
}

const tokensOf = (store) => ({
  template: TEMPLATE_VALUES.includes(store.template) ? store.template : TEMPLATE_VALUES[0],
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  font_family: store.font_family || "",
  card_layout: store.card_layout || "",
  corner_style: store.corner_style || "auto",
  section_spacing: store.section_spacing || "comfortable",
  image_ratio: store.image_ratio || "auto",
  heading_scale: store.heading_scale || "medium",
});

const tokenPatch = (tokens) => ({
  template: TEMPLATE_VALUES.includes(tokens?.template) ? tokens.template : undefined,
  primary_color: cleanColor(tokens?.primary_color),
  secondary_color: cleanColor(tokens?.secondary_color),
  background_color: cleanColor(tokens?.background_color),
  font_family: tokens?.font_family || undefined,
  card_layout: tokens?.card_layout || undefined,
  corner_style: tokens?.corner_style || undefined,
  section_spacing: tokens?.section_spacing || undefined,
  image_ratio: tokens?.image_ratio || undefined,
  heading_scale: tokens?.heading_scale || undefined,
});

export const getTemplateGallery = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ surface: SurfaceInput.optional() }).optional())
  .handler(async ({ data, context }) => {
    const { db, store } = await studioContext(context);
    const surface = data?.surface || "home";
    const [page, presets, products, categories, thankYou] = await Promise.all([
      loadPage(db, store.id, surface),
      db.TemplatePreset.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 24 }),
      db.ProductCategory.filter({ store_id: store.id }, { sort: "sort_order", limit: 30 }),
      db.StoreThankYou.filter({ store_id: store.id }, { limit: 1 }),
    ]);

    return {
      templates: STORE_TEMPLATES,
      presets: asArray(presets).map((preset) => ({
        id: preset.id,
        name: preset.name,
        description: preset.description || "",
        surface: preset.surface || "home",
        sections_count: Number(preset.sections_count) || 0,
        source: preset.source || "custom",
        created_date: preset.created_date,
      })),
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        description: store.description || "",
        logo_url: store.logo_url || "",
        banner_url: store.banner_url || "",
        wilaya_name: store.wilaya_name || "",
        phone: store.phone || "",
        whatsapp: store.whatsapp || "",
        default_delivery_fee: Math.round(Number(store.default_delivery_fee) || 0),
        free_delivery_threshold: Math.round(Number(store.free_delivery_threshold) || 0),
        featured_product_ids: store.featured_product_ids || [],
        ...tokensOf(store),
      },
      surface,
      surface_labels: SURFACE_LABELS,
      thank_you: asArray(thankYou)[0] || null,
      document: resolveDocument(page?.document, surface, store.template),
      section_labels: SECTION_DEFINITIONS.map((definition) => ({ type: definition.type, label: definition.label, surfaces: definition.surfaces })),
      categories: asArray(categories).map((category) => ({ id: category.id, name: category.name })),
      products: asArray(products).map((product) => ({
        id: product.id,
        name: product.name,
        price: Math.round(Number(product.price) || 0),
        compare_at_price: Math.round(Number(product.compare_at_price) || 0),
        image_url: product.images?.[0] || "",
        stock_quantity: Math.round(Number(product.stock_quantity) || 0),
        short_description: product.short_description || "",
      })),
    };
  });

export const applyTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      template: z.enum(TEMPLATE_VALUES),
      surface: SurfaceInput.optional().default("home"),
      mode: z.enum(["all", "sections"]).default("all"),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await studioContext(context);
    const surface = data.surface || "home";
    const sections = defaultDocument(surface, data.template).sections;
    await writeDocument(db, store, surface, sections);

    if (data.mode === "all") {
      const template = STORE_TEMPLATES.find((item) => item.value === data.template);
      await db.Store.update(store.id, {
        template: data.template,
        primary_color: template?.colors?.primary || "",
        secondary_color: template?.colors?.secondary || "",
        background_color: template?.colors?.background || "",
        font_family: template?.font || "",
        card_layout: template?.layout || "",
        corner_style: template?.radius || "auto",
      });
    }

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "template.apply", entityType: "ThemePage",
      summary: `تطبيق قالب ${data.template} (${data.mode === "all" ? "كامل" : "أقسام فقط"}) على ${SURFACE_LABELS[surface]}`,
    });

    return { sections: sections.length, mode: data.mode };
  });

export const applyPreset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      preset_id: z.string().min(1).max(64),
      surface: SurfaceInput.optional().default("home"),
      mode: z.enum(["all", "sections"]).default("all"),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await studioContext(context);
    const preset = await db.TemplatePreset.get(data.preset_id).catch(() => null);
    if (!preset || preset.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
    const surface = data.surface || preset.surface || "home";
    const sections = resolveDocument(preset.document, surface, store.template);
    await writeDocument(db, store, surface, sections);

    if (data.mode === "all" && preset.tokens) {
      const patch = Object.fromEntries(Object.entries(tokenPatch(preset.tokens)).filter(([, value]) => value !== undefined));
      if (Object.keys(patch).length) await db.Store.update(store.id, patch);
    }

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "template.apply_preset", entityType: "TemplatePreset", entityId: preset.id,
      summary: `تطبيق القالب المخصص «${preset.name}» (${data.mode === "all" ? "كامل" : "أقسام فقط"})`,
    });
    return { sections: sections.length };
  });

export const saveCustomTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(60),
      description: z.string().max(200).optional().default(""),
      surface: SurfaceInput.optional().default("home"),
      sections: z
        .array(
          z.object({
            id: z.string().max(40).optional(),
            type: z.string().max(40),
            values: z.record(z.string(), z.unknown()).optional(),
            style: z.record(z.string(), z.unknown()).optional(),
            hidden: z.boolean().optional(),
          }),
        )
        .max(MAX_SECTIONS_PER_PAGE)
        .optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await studioContext(context);
    const surface = data.surface || "home";
    const page = await loadPage(db, store.id, surface);
    // أقسام المحرر غير المنشورة تُحفظ كما هي؛ وإلا يُحفظ المستند المنشور.
    const sections = data.sections?.length
      ? resolveDocument({ version: 1, sections: data.sections }, surface, store.template)
      : resolveDocument(page?.document, surface, store.template);
    const preset = await db.TemplatePreset.create({
      store_id: store.id,
      name: data.name.trim(),
      description: data.description || "",
      surface,
      sections_count: sections.length,
      document: { version: 1, sections },
      tokens: tokensOf(store),
      created_by_name: context.user.full_name || context.user.email || "",
      source: "custom",
    });
    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "template.save", entityType: "TemplatePreset", entityId: preset.id,
      summary: `حفظ قالب مخصص «${preset.name}»`,
    });
    return { id: preset.id };
  });

export const deletePreset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ preset_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await studioContext(context);
    const preset = await db.TemplatePreset.get(data.preset_id).catch(() => null);
    if (!preset || preset.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
    await db.TemplatePreset.delete(preset.id);
    return { ok: true };
  });

export const exportTemplate = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ preset_id: z.string().max(64).optional(), surface: SurfaceInput.optional() }).optional())
  .handler(async ({ data, context }) => {
    const { db, store } = await studioContext(context);
    const surface = data?.surface || "home";
    let name = `قالب ${store.name}`;
    let sections;
    let tokens = tokensOf(store);

    if (data?.preset_id) {
      const preset = await db.TemplatePreset.get(data.preset_id).catch(() => null);
      if (!preset || preset.store_id !== store.id) throw Object.assign(new Error("القالب غير موجود"), { status: 404 });
      name = preset.name;
      sections = resolveDocument(preset.document, preset.surface || surface, store.template);
      tokens = preset.tokens || tokens;
    } else {
      const page = await loadPage(db, store.id, surface);
      sections = resolveDocument(page?.document, surface, store.template);
    }

    const payload = { format: "dzorder-template", version: 1, name, surface, tokens, document: { version: 1, sections } };
    return {
      filename: `${store.slug || "store"}-${surface}-template.json`,
      json: JSON.stringify(payload, null, 2),
    };
  });

export const importTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ json: z.string().min(2).max(200000), name: z.string().max(60).optional().default("") }))
  .handler(async ({ data, context }) => {
    const { db, access, store } = await studioContext(context);
    let parsed;
    try {
      parsed = JSON.parse(data.json);
    } catch {
      throw new Error("الملف ليس JSON صالحاً");
    }
    if (!parsed || typeof parsed !== "object") throw new Error("محتوى القالب غير صالح");
    const surface = ["home", "product", "landing"].includes(parsed.surface) ? parsed.surface : "home";
    const sections = resolveDocument(parsed.document, surface, store.template);
    const tokens = parsed.tokens && typeof parsed.tokens === "object" ? tokenPatch(parsed.tokens) : {};

    const preset = await db.TemplatePreset.create({
      store_id: store.id,
      name: (data.name || parsed.name || "قالب مستورد").toString().trim().slice(0, 60) || "قالب مستورد",
      description: String(parsed.description || "").slice(0, 200),
      surface,
      sections_count: sections.length,
      document: { version: 1, sections },
      tokens: Object.fromEntries(Object.entries(tokens).filter(([, value]) => value !== undefined)),
      created_by_name: context.user.full_name || context.user.email || "",
      source: "imported",
    });

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "template.import", entityType: "TemplatePreset", entityId: preset.id,
      summary: `استيراد قالب «${preset.name}» (${sections.length} قسم)`,
    });
    return { id: preset.id, sections: sections.length };
  });

// إعادة ضبط قسم واحد إلى قيمه الافتراضية دون المساس بترتيب الصفحة.
export const resetSection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      section_id: z.string().min(1).max(40),
      surface: SurfaceInput.optional().default("home"),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await studioContext(context);
    const surface = data.surface || "home";
    const page = await loadPage(db, store.id, surface);
    const sections = resolveDocument(page?.document, surface, store.template);
    const index = sections.findIndex((section) => section.id === data.section_id);
    if (index === -1) throw Object.assign(new Error("القسم غير موجود"), { status: 404 });
    const definition = sectionDefinition(sections[index].type);
    if (!definition) throw new Error("نوع القسم غير مدعوم");
    const fresh = createSection(sections[index].type);
    sections[index] = { ...sections[index], values: fresh.values };
    await writeDocument(db, store, surface, sections);
    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "template.reset_section", entityType: "ThemePage",
      summary: `إعادة ضبط قسم «${definition.label}»`,
    });
    return { sections: sections.length };
  });