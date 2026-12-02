import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  CARD_LAYOUTS,
  CARD_STYLE_VALUES,
  CONTENT_WIDTH_VALUES,
  CORNER_VALUES,
  DEFAULT_COLORS,
  FONT_VALUES,
  HERO_STYLE_VALUES,
  FOOTER_SHAPE_VALUES,
  GRID_GAP_VALUES,
  HEADER_SHAPE_VALUES,
  HEADING_FONT_VALUES,
  HEADING_SCALE_VALUES,
  IMAGE_RATIO_VALUES,
  SPACING_VALUES,
  STORE_FONTS,
  STORE_THEMES,
  isHex,
} from "@/lib/storefront-theme";
import { STORE_TEMPLATES, TEMPLATE_VALUES } from "@/lib/store-templates";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const THEME_VALUES = ["modern_minimal", "elegant_boutique", "professional_commerce", "dawn_classic", "bold_editorial"];
const LAYOUT_VALUES = ["grid", "list", "showcase"];

async function requireOwnerStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const cleanColor = (value, field) => {
  if (!value) return "";
  if (!isHex(value)) throw new Error(`قيمة ${field} يجب أن تكون لوناً بصيغة #RRGGBB`);
  return String(value).trim();
};

const COLOR_FIELDS = {
  header_bg: "خلفية الترويسة",
  header_text: "نص الترويسة",
  footer_bg: "خلفية التذييل",
  footer_text: "نص التذييل",
  card: "خلفية البطاقات",
  text: "لون النص",
  muted: "النص الثانوي",
};

const pickValue = (value, values, fallback) => (values.includes(value) ? value : fallback);

// ألوان العناصر + الخطوط والتباعد وشكل الترويسة والتذييل.
const cleanAppearance = (input = {}) => {
  const source = input && typeof input === "object" ? input : {};
  const appearance = {};
  for (const [field, label] of Object.entries(COLOR_FIELDS)) {
    appearance[field] = cleanColor(source[field], label);
  }
  appearance.heading_font = pickValue(source.heading_font, HEADING_FONT_VALUES, "auto");
  appearance.grid_gap = pickValue(source.grid_gap, GRID_GAP_VALUES, "normal");
  appearance.content_width = pickValue(source.content_width, CONTENT_WIDTH_VALUES, "standard");
  appearance.header_shape = pickValue(source.header_shape, HEADER_SHAPE_VALUES, "auto");
  appearance.footer_shape = pickValue(source.footer_shape, FOOTER_SHAPE_VALUES, "auto");
  appearance.hero_style = pickValue(source.hero_style, HERO_STYLE_VALUES, "auto");
  appearance.card_style = pickValue(source.card_style, CARD_STYLE_VALUES, "auto");
  // مفاتيح محرر المتجر (T1) تُحفظ كما هي حتى لا يمسحها نشر القالب.
  [
    "font_pair",
    "dark_mode",
    "footer_note",
    "show_whatsapp",
    "show_messenger",
    "messenger_link",
    "show_call",
    "back_to_top",
    // مفاتيح سوق السمات (D2) — تبقى كما هي عند نشر القالب.
    "nav_mode",
    "footer_layout",
    "hero_media_type",
    "hero_media_url",
    "favicon_url",
    "surface",
    "border",
  ].forEach((key) => {
    if (source[key] !== undefined) appearance[key] = source[key];
  });
  return appearance;
};

const appearanceSchema = z
  .object({
    header_bg: z.string().max(7).optional(),
    header_text: z.string().max(7).optional(),
    footer_bg: z.string().max(7).optional(),
    footer_text: z.string().max(7).optional(),
    card: z.string().max(7).optional(),
    text: z.string().max(7).optional(),
    muted: z.string().max(7).optional(),
    heading_font: z.enum(HEADING_FONT_VALUES).optional(),
    grid_gap: z.enum(GRID_GAP_VALUES).optional(),
    content_width: z.enum(CONTENT_WIDTH_VALUES).optional(),
    header_shape: z.enum(HEADER_SHAPE_VALUES).optional(),
    footer_shape: z.enum(FOOTER_SHAPE_VALUES).optional(),
    hero_style: z.enum(HERO_STYLE_VALUES).optional(),
    card_style: z.enum(CARD_STYLE_VALUES).optional(),
  })
  .optional();

export const getThemeStudio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const products = asArray(
      await db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 100 }),
    );
    return {
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        description: store.description || "",
        logo_url: store.logo_url || "",
        banner_url: store.banner_url || "",
        phone: store.phone || "",
        whatsapp: store.whatsapp || "",
        theme: store.theme || "",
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
        appearance: store.appearance || {},
        draft_appearance: store.draft_appearance || {},
        featured_product_ids: store.featured_product_ids || [],
        draft_theme: store.draft_theme || "",
        draft_template: TEMPLATE_VALUES.includes(store.draft_template) ? store.draft_template : "",
        draft_primary_color: store.draft_primary_color || "",
        draft_secondary_color: store.draft_secondary_color || "",
        draft_background_color: store.draft_background_color || "",
        draft_font_family: store.draft_font_family || "",
        draft_card_layout: store.draft_card_layout || "",
        draft_corner_style: store.draft_corner_style || "",
        draft_section_spacing: store.draft_section_spacing || "",
        draft_image_ratio: store.draft_image_ratio || "",
        draft_heading_scale: store.draft_heading_scale || "",
        draft_featured_product_ids: store.draft_featured_product_ids || [],
        is_published: !!store.is_published,
        is_suspended: !!store.is_suspended,
        theme_updated_at: store.theme_updated_at || "",
      },
      themes: STORE_THEMES,
      templates: STORE_TEMPLATES,
      layouts: CARD_LAYOUTS,
      fonts: STORE_FONTS,
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        price: Math.round(Number(product.price) || 0),
        image_url: product.images?.[0] || "",
        stock_quantity: Math.round(Number(product.stock_quantity) || 0),
      })),
    };
  });

export const saveThemeDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      theme: z.enum(THEME_VALUES),
      template: z.enum(TEMPLATE_VALUES),
      primary_color: z.string().max(7).optional(),
      secondary_color: z.string().max(7).optional(),
      background_color: z.string().max(7).optional(),
      font_family: z.enum(FONT_VALUES),
      card_layout: z.enum(LAYOUT_VALUES),
      corner_style: z.enum(CORNER_VALUES).optional(),
      section_spacing: z.enum(SPACING_VALUES).optional(),
      image_ratio: z.enum(IMAGE_RATIO_VALUES).optional(),
      heading_scale: z.enum(HEADING_SCALE_VALUES).optional(),
      appearance: appearanceSchema,
      featured_product_ids: z.array(z.string().max(64)).max(12).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);

    let featured = [];
    if (data.featured_product_ids?.length) {
      const owned = await db.Product.filter({ store_id: store.id, id: { $in: data.featured_product_ids } }, { limit: 12 });
      featured = asArray(owned).map((product) => product.id);
    }

    await db.Store.update(store.id, {
      draft_theme: data.theme,
      draft_template: data.template,
      draft_primary_color: cleanColor(data.primary_color, "اللون الأساسي"),
      draft_secondary_color: cleanColor(data.secondary_color, "اللون الثانوي"),
      draft_background_color: cleanColor(data.background_color, "لون الخلفية"),
      draft_font_family: data.font_family,
      draft_card_layout: data.card_layout,
      draft_corner_style: data.corner_style || "auto",
      draft_section_spacing: data.section_spacing || "comfortable",
      draft_image_ratio: data.image_ratio || "auto",
      draft_heading_scale: data.heading_scale || "medium",
      draft_appearance: cleanAppearance(data.appearance),
      draft_featured_product_ids: featured,
    });

    return { ok: true, saved_at: new Date().toISOString() };
  });

export const publishTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    if (store.is_suspended) throw new Error("لا يمكن نشر متجر موقوف من الإدارة");

    const theme = THEME_VALUES.includes(store.draft_theme) ? store.draft_theme : store.theme || "modern_minimal";
    const layout = LAYOUT_VALUES.includes(store.draft_card_layout)
      ? store.draft_card_layout
      : store.card_layout || "grid";
    const fallback = DEFAULT_COLORS[theme];
    const font = FONT_VALUES.includes(store.draft_font_family)
      ? store.draft_font_family
      : FONT_VALUES.includes(store.font_family)
        ? store.font_family
        : "plex";

    const template = TEMPLATE_VALUES.includes(store.draft_template)
      ? store.draft_template
      : TEMPLATE_VALUES.includes(store.template)
        ? store.template
        : TEMPLATE_VALUES[0];

    await db.Store.update(store.id, {
      theme,
      template,
      font_family: font,
      card_layout: layout,
      corner_style: CORNER_VALUES.includes(store.draft_corner_style)
        ? store.draft_corner_style
        : CORNER_VALUES.includes(store.corner_style)
          ? store.corner_style
          : "auto",
      section_spacing: SPACING_VALUES.includes(store.draft_section_spacing)
        ? store.draft_section_spacing
        : SPACING_VALUES.includes(store.section_spacing)
          ? store.section_spacing
          : "comfortable",
      image_ratio: IMAGE_RATIO_VALUES.includes(store.draft_image_ratio)
        ? store.draft_image_ratio
        : IMAGE_RATIO_VALUES.includes(store.image_ratio)
          ? store.image_ratio
          : "auto",
      heading_scale: HEADING_SCALE_VALUES.includes(store.draft_heading_scale)
        ? store.draft_heading_scale
        : HEADING_SCALE_VALUES.includes(store.heading_scale)
          ? store.heading_scale
          : "medium",
      appearance: Object.keys(store.draft_appearance || {}).length
        ? cleanAppearance(store.draft_appearance)
        : store.appearance || {},
      primary_color: isHex(store.draft_primary_color) ? store.draft_primary_color : isHex(store.primary_color) ? store.primary_color : fallback.primary,
      secondary_color: isHex(store.draft_secondary_color) ? store.draft_secondary_color : isHex(store.secondary_color) ? store.secondary_color : fallback.secondary,
      background_color: isHex(store.draft_background_color) ? store.draft_background_color : isHex(store.background_color) ? store.background_color : fallback.background,
      featured_product_ids: store.draft_featured_product_ids?.length
        ? store.draft_featured_product_ids
        : store.featured_product_ids || [],
      is_published: true,
      theme_updated_at: new Date().toISOString(),
    });
    return { ok: true };
  });

export const setStorePublished = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ published: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    if (data.published && store.is_suspended) throw new Error("لا يمكن نشر متجر موقوف من الإدارة");
    await db.Store.update(store.id, { is_published: data.published });
    return { ok: true, published: data.published };
  });

export const restoreDefaultTheme = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const defaults = DEFAULT_COLORS.modern_minimal;
    await db.Store.update(store.id, {
      theme: "modern_minimal",
      template: "dawn",
      primary_color: defaults.primary,
      secondary_color: defaults.secondary,
      background_color: defaults.background,
      font_family: "plex",
      card_layout: "grid",
      corner_style: "auto",
      section_spacing: "comfortable",
      image_ratio: "auto",
      heading_scale: "medium",
      appearance: {},
      draft_appearance: {},
      featured_product_ids: [],
      draft_theme: "",
      draft_template: "",
      draft_primary_color: "",
      draft_secondary_color: "",
      draft_background_color: "",
      draft_font_family: "",
      draft_card_layout: "",
      draft_corner_style: "",
      draft_section_spacing: "",
      draft_image_ratio: "",
      draft_heading_scale: "",
      draft_featured_product_ids: [],
      theme_updated_at: new Date().toISOString(),
    });
    return { ok: true };
  });