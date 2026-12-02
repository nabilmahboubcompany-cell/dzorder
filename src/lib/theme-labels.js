// تسميات عربية لقيم السمة: تُستخدم في البطاقات ونافذة التأكيد وسجل الإصدارات.
import {
  BUTTON_SHAPES,
  CARD_LAYOUTS,
  CONTENT_WIDTHS,
  CORNER_STYLES,
  HEADING_SCALES,
  SECTION_SPACINGS,
  fontMeta,
} from "@/lib/storefront-theme";
import { STORE_TEMPLATES } from "@/lib/store-templates";

export const labelOf = (list, value) => list.find((item) => item.value === value)?.label || String(value || "—");

export const CHROME_OPTIONS = {
  logo: [
    { value: "right", label: "شعار يمين" },
    { value: "center", label: "شعار وسط" },
  ],
  nav: [
    { value: "inline", label: "قائمة أفقية" },
    { value: "drawer", label: "قائمة درج" },
  ],
  footer: [
    { value: "columns", label: "أعمدة" },
    { value: "links", label: "روابط" },
    { value: "contact", label: "تواصل" },
  ],
};

export const fontLabel = (value) => fontMeta(value).label;
export const templateLabel = (value) => STORE_TEMPLATES.find((item) => item.value === value)?.label || value;

const HERO_LABEL = { none: "بدون خلفية", image: "صورة", video: "فيديو" };

// وصف مقروء لكل مجموعة من مجموعات السمة.
export function describeTokens(tokens = {}) {
  const palette = tokens.palette || {};
  const fonts = tokens.fonts || {};
  const buttons = tokens.buttons || {};
  const chrome = tokens.chrome || {};
  const layout = tokens.layout || {};
  const hero = tokens.hero || {};
  const identity = tokens.identity || {};
  return [
    {
      key: "palette",
      label: "الألوان",
      value: `أساسي ${palette.primary || "—"} · ثانوي ${palette.secondary || "—"} · خلفية ${palette.background || "—"}`,
      swatch: [palette.primary, palette.secondary, palette.background, palette.surface, palette.text],
    },
    { key: "fonts", label: "الخطوط", value: `${fontLabel(fonts.heading)} للعناوين · ${fontLabel(fonts.body)} للنص` },
    {
      key: "buttons",
      label: "الأزرار والزوايا",
      value: `${labelOf(BUTTON_SHAPES, buttons.button_shape)} · ${labelOf(CORNER_STYLES, buttons.corner_style)}`,
    },
    {
      key: "chrome",
      label: "الرأس والتذييل",
      value: `${labelOf(CHROME_OPTIONS.logo, chrome.logo)} · ${labelOf(CHROME_OPTIONS.nav, chrome.nav)} · تذييل ${labelOf(CHROME_OPTIONS.footer, chrome.footer)}`,
    },
    {
      key: "layout",
      label: "الحاوية والتباعد",
      value: `${labelOf(CONTENT_WIDTHS, layout.content_width)} · ${labelOf(SECTION_SPACINGS, layout.section_spacing)} · ${labelOf(CARD_LAYOUTS, layout.card_layout)} · ${labelOf(HEADING_SCALES, layout.heading_scale)}`,
    },
    { key: "hero", label: "خلفية الهيرو", value: HERO_LABEL[hero.hero_type] || "بدون خلفية" },
    { key: "identity", label: "الشعار والأيقونة", value: identity.logo_url || identity.favicon_url ? "مخصّص" : "بدون" },
  ];
}

export const HERO_TYPE_OPTIONS = [
  { value: "none", label: "بدون خلفية" },
  { value: "image", label: "صورة" },
  { value: "video", label: "فيديو" },
];