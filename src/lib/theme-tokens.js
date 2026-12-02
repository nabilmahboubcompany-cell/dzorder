// D2 — تحويل السمات: توكنات مغلقة (ألوان hex، enum، نص قصير) وربطها بحقول المتجر
// التي يقرأها المتجر العام فوراً. كل الدوال نقية وتعمل على الخادم والمتصفح.
import {
  BUTTON_SHAPES,
  CARD_LAYOUTS,
  CONTENT_WIDTHS,
  CORNER_STYLES,
  FONT_VALUES,
  FOOTER_SHAPES,
  HEADER_SHAPES,
  HEADING_FONTS,
  HEADING_SCALES,
  SECTION_SPACINGS,
  isHex,
} from "@/lib/storefront-theme";
import { TEMPLATE_VALUES } from "@/lib/store-templates";
import { CATALOG_VERSION, EXPORT_FORMAT, GROUP_LABELS, PAGE_TYPE_VALUES } from "@/lib/theme-catalog";

const values = (list) => list.map((item) => item.value);

const BUTTON_VALUES = values(BUTTON_SHAPES);
const CORNER_VALUES = values(CORNER_STYLES);
const WIDTH_VALUES = values(CONTENT_WIDTHS);
const SPACING_VALUES = values(SECTION_SPACINGS);
const SCALE_VALUES = values(HEADING_SCALES);
const LAYOUT_VALUES = values(CARD_LAYOUTS);
const HEADER_SHAPE_VALUES = values(HEADER_SHAPES);
const FOOTER_SHAPE_VALUES = values(FOOTER_SHAPES);
const HEADING_FONT_VALUES = values(HEADING_FONTS);

export const TOKEN_GROUPS = [
  { key: "palette", label: "الألوان" },
  { key: "fonts", label: "الخطوط" },
  { key: "buttons", label: "الأزرار والزوايا" },
  { key: "chrome", label: "الرأس والتذييل" },
  { key: "layout", label: "الحاوية والتباعد" },
  { key: "hero", label: "خلفية الهيرو" },
  { key: "identity", label: "الشعار والأيقونة" },
];

export const DEFAULT_TOKENS = {
  palette: {
    primary: "#0F766E",
    secondary: "#134E4A",
    background: "#FFFFFF",
    surface: "#FFFFFF",
    text: "#111318",
    border: "#E3E5E9",
    dark_mode: false,
  },
  fonts: { heading: "plex", body: "plex" },
  buttons: { button_shape: "soft", corner_style: "soft" },
  chrome: { logo: "right", nav: "inline", footer: "columns", header_shape: "auto", footer_shape: "auto" },
  layout: { content_width: "standard", section_spacing: "comfortable", card_layout: "grid", heading_scale: "medium", template: "atelier" },
  hero: { hero_type: "none", hero_url: "" },
  identity: { logo_url: "", favicon_url: "" },
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);
const color = (value, fallback) => (HEX.test(String(value || "").trim()) ? String(value).trim().toUpperCase() : fallback);
const text = (value, max) => String(value || "").slice(0, max);

export const isDarkColor = (value) => {
  const hex = color(value, "#000000").slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
};

export const readableOn = (background) => (isDarkColor(background) ? "#FFFFFF" : "#111318");

export function mixHex(a, b, weight = 0.5) {
  const parse = (value, fallback) => {
    const hex = color(value, fallback).slice(1);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  };
  const first = parse(a, "#111318");
  const second = parse(b, "#FFFFFF");
  const ratio = Math.min(1, Math.max(0, Number(weight) || 0));
  return (
    "#" +
    first
      .map((channel, index) => Math.round(channel * (1 - ratio) + second[index] * ratio).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function normalizeTokens(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const palette = source.palette || {};
  const fonts = source.fonts || {};
  const buttons = source.buttons || {};
  const chrome = source.chrome || {};
  const layout = source.layout || {};
  const hero = source.hero || {};
  const identity = source.identity || {};
  return {
    palette: {
      primary: color(palette.primary, DEFAULT_TOKENS.palette.primary),
      secondary: color(palette.secondary, DEFAULT_TOKENS.palette.secondary),
      background: color(palette.background, DEFAULT_TOKENS.palette.background),
      surface: color(palette.surface, DEFAULT_TOKENS.palette.surface),
      text: color(palette.text, DEFAULT_TOKENS.palette.text),
      border: color(palette.border, DEFAULT_TOKENS.palette.border),
      dark_mode: palette.dark_mode === true,
    },
    fonts: {
      heading: pick(fonts.heading, FONT_VALUES, DEFAULT_TOKENS.fonts.heading),
      body: pick(fonts.body, FONT_VALUES, DEFAULT_TOKENS.fonts.body),
    },
    buttons: {
      button_shape: pick(buttons.button_shape, BUTTON_VALUES, DEFAULT_TOKENS.buttons.button_shape),
      corner_style: pick(buttons.corner_style, CORNER_VALUES, DEFAULT_TOKENS.buttons.corner_style),
    },
    chrome: {
      logo: pick(chrome.logo, ["right", "center"], "right"),
      nav: pick(chrome.nav, ["inline", "drawer"], "inline"),
      footer: pick(chrome.footer, ["columns", "links", "contact"], "columns"),
      header_shape: pick(chrome.header_shape, HEADER_SHAPE_VALUES, "auto"),
      footer_shape: pick(chrome.footer_shape, FOOTER_SHAPE_VALUES, "auto"),
    },
    layout: {
      content_width: pick(layout.content_width, WIDTH_VALUES, "standard"),
      section_spacing: pick(layout.section_spacing, SPACING_VALUES, "comfortable"),
      card_layout: pick(layout.card_layout, LAYOUT_VALUES, "grid"),
      heading_scale: pick(layout.heading_scale, SCALE_VALUES, "medium"),
      template: pick(layout.template, TEMPLATE_VALUES, "atelier"),
    },
    hero: {
      hero_type: pick(hero.hero_type, ["none", "image", "video"], "none"),
      hero_url: text(hero.hero_url, 500),
    },
    identity: {
      logo_url: text(identity.logo_url, 500),
      favicon_url: text(identity.favicon_url, 500),
    },
  };
}

export const tokensFromPreset = (preset = {}) =>
  normalizeTokens({
    palette: preset.palette,
    fonts: preset.fonts,
    buttons: preset.chrome,
    chrome: preset.chrome,
    layout: preset.layout,
    hero: preset.hero,
    identity: {},
  });

export function tokensFromStore(store = {}) {
  const appearance = store.appearance && typeof store.appearance === "object" ? store.appearance : {};
  return normalizeTokens({
    palette: {
      primary: store.primary_color,
      secondary: store.secondary_color,
      background: store.background_color,
      surface: appearance.card,
      text: appearance.text,
      border: appearance.border,
      dark_mode: appearance.dark_mode === true,
    },
    fonts: {
      heading: appearance.heading_font && appearance.heading_font !== "auto" ? appearance.heading_font : store.font_family,
      body: store.font_family,
    },
    buttons: { button_shape: store.button_shape, corner_style: store.corner_style },
    chrome: {
      logo: store.header_style === "centered" ? "center" : "right",
      nav: appearance.nav_mode === "drawer" ? "drawer" : "inline",
      footer: appearance.footer_layout,
      header_shape: appearance.header_shape,
      footer_shape: appearance.footer_shape,
    },
    layout: {
      content_width: appearance.content_width,
      section_spacing: store.section_spacing,
      card_layout: store.card_layout,
      heading_scale: store.heading_scale,
      template: store.template,
    },
    hero: { hero_type: appearance.hero_media_type, hero_url: appearance.hero_media_url },
    identity: { logo_url: store.logo_url, favicon_url: appearance.favicon_url },
  });
}

const FOOTER_SHAPE_FOR = { columns: "columns", links: "minimal", contact: "centered" };

// الحقول التي يقرأها المتجر العام — تطبيق السمة فوري بلا إعادة بناء.
export function storePatchFromTokens(input, store = {}) {
  const tokens = normalizeTokens(input);
  const appearance = { ...(store.appearance && typeof store.appearance === "object" ? store.appearance : {}) };
  Object.assign(appearance, {
    text: tokens.palette.text,
    muted: mixHex(tokens.palette.text, tokens.palette.background, 0.42),
    card: tokens.palette.surface,
    surface: tokens.palette.surface,
    border: tokens.palette.border,
    header_bg: tokens.palette.surface,
    header_text: tokens.palette.text,
    footer_bg: tokens.palette.secondary,
    footer_text: readableOn(tokens.palette.secondary),
    heading_font: tokens.fonts.heading === tokens.fonts.body ? "auto" : tokens.fonts.heading,
    content_width: tokens.layout.content_width,
    header_shape: tokens.chrome.header_shape,
    footer_shape: tokens.chrome.footer_shape === "auto" ? FOOTER_SHAPE_FOR[tokens.chrome.footer] : tokens.chrome.footer_shape,
    footer_layout: tokens.chrome.footer,
    nav_mode: tokens.chrome.nav,
    dark_mode: tokens.palette.dark_mode,
    hero_media_type: tokens.hero.hero_type,
    hero_media_url: tokens.hero.hero_url,
    favicon_url: tokens.identity.favicon_url,
  });

  const patch = {
    primary_color: tokens.palette.primary,
    secondary_color: tokens.palette.secondary,
    background_color: tokens.palette.background,
    font_family: tokens.fonts.body,
    button_shape: tokens.buttons.button_shape,
    corner_style: tokens.buttons.corner_style,
    section_spacing: tokens.layout.section_spacing,
    card_layout: tokens.layout.card_layout,
    heading_scale: tokens.layout.heading_scale,
    template: tokens.layout.template,
    header_style: tokens.chrome.logo === "center" ? "centered" : "classic",
    appearance,
    theme_updated_at: new Date().toISOString(),
  };
  if (tokens.identity.logo_url) patch.logo_url = tokens.identity.logo_url;
  return patch;
}

// فرق مختصر: أسماء المجموعات التي تغيّرت فقط.
export function diffTokens(previous, next) {
  const before = normalizeTokens(previous);
  const after = normalizeTokens(next);
  return Object.keys(GROUP_LABELS).filter(
    (group) => JSON.stringify(before[group] || {}) !== JSON.stringify(after[group] || {}),
  );
}

export const diffSummary = (previous, next) => {
  const groups = diffTokens(previous, next);
  return groups.length ? groups.map((group) => GROUP_LABELS[group]).join("، ") : "لا تغيير في القيم";
};

// ملف التصدير: الإصدار + السمة + قوالب الصفحات + إعدادات المقاطع.
export function buildBundle({ store, tokens, pageTemplates = [], sectionPresets = [] }) {
  return {
    format: EXPORT_FORMAT,
    version: CATALOG_VERSION,
    exported_at: new Date().toISOString(),
    store: { id: store.id, name: store.name },
    theme: normalizeTokens(tokens),
    page_templates: pageTemplates.map((template) => ({
      page_type: template.page_type,
      name: text(template.name, 60),
      sections: Array.isArray(template.sections) ? template.sections.slice(0, 20) : [],
      is_active: template.is_active === true,
    })),
    section_presets: sectionPresets.map((preset) => ({
      section_type: text(preset.section_type, 40),
      name: text(preset.name, 60),
      values: preset.values && typeof preset.values === "object" ? preset.values : {},
      style: preset.style && typeof preset.style === "object" ? preset.style : {},
    })),
  };
}

// تحقق صريح: رسالة عربية واضحة عند إصدار غير مدعوم أو ملف تالف.
export function validateBundle(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "الملف ليس ملف سمة صالحاً." };
  if (raw.format !== EXPORT_FORMAT) {
    return { ok: false, error: "هذا الملف ليس ملف سمة DzOrder. تأكد أنك اخترت ملف JSON صادراً من المنصة." };
  }
  const version = Number(raw.version);
  if (!Number.isFinite(version)) return { ok: false, error: "الملف لا يحتوي رقم إصدار. أعد تصديره من نسخة أحدث." };
  if (version !== CATALOG_VERSION) {
    return {
      ok: false,
      error: `إصدار ملف السمة (v${version}) غير مدعوم. هذه النسخة تقبل v${CATALOG_VERSION} فقط.`,
    };
  }
  if (!raw.theme || typeof raw.theme !== "object") return { ok: false, error: "الملف لا يحتوي بيانات سمة." };
  const pageTemplates = Array.isArray(raw.page_templates) ? raw.page_templates : [];
  const invalid = pageTemplates.find((template) => !PAGE_TYPE_VALUES.includes(template?.page_type));
  if (invalid) return { ok: false, error: "الملف يحتوي نوع صفحة غير معروف." };
  return {
    ok: true,
    bundle: {
      store_id: String(raw.store?.id || ""),
      store_name: String(raw.store?.name || ""),
      tokens: normalizeTokens(raw.theme),
      page_templates: pageTemplates.slice(0, 40),
      section_presets: (Array.isArray(raw.section_presets) ? raw.section_presets : []).slice(0, 60),
    },
  };
}