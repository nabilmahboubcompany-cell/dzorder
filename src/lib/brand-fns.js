// The brand builder: everything a merchant can change about their template's
// identity (logo, name, announcement strip, colors, font, template, card
// layout, header style) saved and published in one action.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  BUTTON_SHAPES,
  CARD_LAYOUTS,
  CHECKOUT_MODES,
  CORNER_VALUES,
  FONT_VALUES,
  HEADER_STYLES,
  HEADING_SCALE_VALUES,
  IMAGE_RATIO_VALUES,
  SPACING_VALUES,
  STORE_FONTS,
  isHex,
} from "@/lib/storefront-theme";
import { STORE_TEMPLATES, TEMPLATE_VALUES } from "@/lib/store-templates";
import { orderFormPayload, resolveOrderForm } from "@/lib/landing-form";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const LAYOUT_VALUES = CARD_LAYOUTS.map((layout) => layout.value);
const HEADER_VALUES = HEADER_STYLES.map((style) => style.value);
const BUTTON_VALUES = BUTTON_SHAPES.map((shape) => shape.value);
const CHECKOUT_VALUES = CHECKOUT_MODES.map((mode) => mode.value);
const safeUrl = (value) => /^(https?:\/\/|\/)[^\s"'<>]*$/i.test(String(value || "").trim());

async function requireOwnerStudio(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const brandStore = (store) => ({
  id: store.id,
  name: store.name || "",
  slug: store.slug || "",
  description: store.description || "",
  logo_url: store.logo_url || "",
  banner_url: store.banner_url || "",
  phone: store.phone || "",
  whatsapp: store.whatsapp || "",
  wilaya_name: store.wilaya_name || "",
  template: TEMPLATE_VALUES.includes(store.template) ? store.template : TEMPLATE_VALUES[0],
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  font_family: store.font_family || "",
  card_layout: store.card_layout || "",
  header_style: HEADER_VALUES.includes(store.header_style) ? store.header_style : "auto",
  button_shape: BUTTON_VALUES.includes(store.button_shape) ? store.button_shape : "auto",
  corner_style: CORNER_VALUES.includes(store.corner_style) ? store.corner_style : "auto",
  section_spacing: SPACING_VALUES.includes(store.section_spacing) ? store.section_spacing : "comfortable",
  image_ratio: IMAGE_RATIO_VALUES.includes(store.image_ratio) ? store.image_ratio : "auto",
  heading_scale: HEADING_SCALE_VALUES.includes(store.heading_scale) ? store.heading_scale : "medium",
  checkout_mode: CHECKOUT_VALUES.includes(store.checkout_mode) ? store.checkout_mode : "cart",
  quick_checkout_enabled: store.quick_checkout_enabled !== false,
  quantity_selector_enabled: store.quantity_selector_enabled !== false,
  nav_links: (Array.isArray(store.nav_links) ? store.nav_links : []).map((link) => ({
    label: link?.label || "",
    url: link?.url || "",
  })),
  product_form: resolveOrderForm(store.product_form),
  announcement_text: store.announcement_text || "",
  announcement_enabled: !!store.announcement_enabled,
});

export const getBrandStudio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwnerStudio(context);
    const products = asArray(
      await db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 12 }),
    );

    return {
      store: brandStore(store),
      templates: STORE_TEMPLATES,
      fonts: STORE_FONTS,
      layouts: CARD_LAYOUTS,
      headerStyles: HEADER_STYLES,
      buttonShapes: BUTTON_SHAPES,
      checkoutModes: CHECKOUT_MODES,
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug || "",
        images: product.images || [],
        price: round(product.price),
        compare_at_price: round(product.compare_at_price),
        stock_quantity: round(product.stock_quantity),
        has_variants: !!product.has_variants,
        sold_count: round(product.sold_count),
      })),
    };
  });

const colorField = z.string().max(7).optional();

export const saveBrand = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(60),
      description: z.string().max(300).optional(),
      logo_url: z.string().max(700).optional(),
      banner_url: z.string().max(700).optional(),
      template: z.enum(TEMPLATE_VALUES),
      primary_color: colorField,
      secondary_color: colorField,
      background_color: colorField,
      font_family: z.enum(FONT_VALUES),
      card_layout: z.enum(LAYOUT_VALUES),
      header_style: z.enum(HEADER_VALUES),
      button_shape: z.enum(BUTTON_VALUES).optional(),
      checkout_mode: z.enum(CHECKOUT_VALUES).optional(),
      quick_checkout_enabled: z.boolean().optional(),
      quantity_selector_enabled: z.boolean().optional(),
      corner_style: z.enum(CORNER_VALUES).optional(),
      section_spacing: z.enum(SPACING_VALUES).optional(),
      image_ratio: z.enum(IMAGE_RATIO_VALUES).optional(),
      heading_scale: z.enum(HEADING_SCALE_VALUES).optional(),
      nav_links: z
        .array(z.object({ label: z.string().max(20), url: z.string().max(300) }))
        .max(6)
        .optional(),
      product_form: z.any().optional(),
      announcement_text: z.string().max(120).optional(),
      announcement_enabled: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwnerStudio(context);
    if (store.is_suspended) throw new Error("لا يمكن تعديل متجر موقوف من الإدارة");

    const color = (value, label) => {
      if (!value) return "";
      if (!isHex(value)) throw new Error(`قيمة ${label} يجب أن تكون لوناً بصيغة #RRGGBB`);
      return String(value).trim();
    };

    const logo = safeUrl(data.logo_url) ? String(data.logo_url).trim() : "";
    const banner = safeUrl(data.banner_url) ? String(data.banner_url).trim() : "";
    const navLinks = (Array.isArray(data.nav_links) ? data.nav_links : [])
      .filter((link) => link?.label?.trim() && safeUrl(link?.url))
      .slice(0, 6)
      .map((link) => ({ label: link.label.trim().slice(0, 20), url: String(link.url).trim().slice(0, 300) }));

    await db.Store.update(store.id, {
      name: data.name.trim(),
      description: String(data.description || "").trim().slice(0, 300),
      logo_url: logo,
      banner_url: banner,
      nav_links: navLinks,
      product_form: orderFormPayload(data.product_form),
      button_shape: data.button_shape || "auto",
      checkout_mode: data.checkout_mode || "cart",
      quick_checkout_enabled: data.quick_checkout_enabled !== false,
      quantity_selector_enabled: data.quantity_selector_enabled !== false,
      template: data.template,
      primary_color: color(data.primary_color, "اللون الأساسي"),
      secondary_color: color(data.secondary_color, "اللون الثانوي"),
      background_color: color(data.background_color, "لون الخلفية"),
      font_family: data.font_family,
      card_layout: data.card_layout,
      header_style: data.header_style,
      corner_style: data.corner_style || "auto",
      section_spacing: data.section_spacing || "comfortable",
      image_ratio: data.image_ratio || "auto",
      heading_scale: data.heading_scale || "medium",
      announcement_text: String(data.announcement_text || "").trim().slice(0, 120),
      announcement_enabled: !!data.announcement_enabled,
      theme_updated_at: new Date().toISOString(),
    });

    return { ok: true, store: brandStore({ ...store, ...data, logo_url: logo }) };
  });