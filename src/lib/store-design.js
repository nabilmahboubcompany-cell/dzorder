// Store builder design layer: the merchant-facing tokens of a storefront
// (colors, Arabic font pair, corner, spacing, button shape, container width,
// dark mode) and the five ready-made Arabic themes.
import {
  BUTTON_SHAPES,
  CONTENT_WIDTHS,
  CORNER_STYLES,
  SECTION_SPACINGS,
  STORE_FONTS,
} from "@/lib/storefront-theme";

export const BUTTON_VALUES = BUTTON_SHAPES.map((shape) => shape.value);
export const CORNER_OPTIONS = CORNER_STYLES;
export const SPACING_OPTIONS = SECTION_SPACINGS;
export const WIDTH_OPTIONS = CONTENT_WIDTHS;

// أزواج خطوط عربية جاهزة: خط للعناوين وخط للنص.
export const FONT_PAIRS = [
  {
    value: "readex",
    label: "ريدكس موحّد",
    hint: "عناوين ونصوص بنفس العائلة — هادئ ومقروء.",
    heading: "readex",
    body: "readex",
  },
  {
    value: "tajawal_cairo",
    label: "تجوال + القاهرة",
    hint: "عناوين ناعمة ونص واضح — مناسب للمتاجر العامة.",
    heading: "tajawal",
    body: "cairo",
  },
  {
    value: "plex",
    label: "IBM Plex",
    hint: "هندسي محايد — الأفضل للمنتجات التقنية.",
    heading: "plex",
    body: "plex",
  },
  {
    value: "cairo_kufi",
    label: "القاهرة + كوفي",
    hint: "عناوين كوفية قوية مع نص سلس — للعروض الجسورة.",
    heading: "kufi",
    body: "cairo",
  },
  {
    value: "almarai_amiri",
    label: "المراعي + أميري",
    hint: "لمسة نسخية راقية — للمجوهرات والعطور.",
    heading: "amiri",
    body: "almarai",
  },
];

export const FONT_PAIR_VALUES = FONT_PAIRS.map((pair) => pair.value);
export const fontPairMeta = (value) => FONT_PAIRS.find((pair) => pair.value === value) || null;
export const fontStack = (value) =>
  STORE_FONTS.find((font) => font.value === value)?.stack || STORE_FONTS[0].stack;

// خمس سمات جاهزة: ثلاث عالمية بأسمائها المعروفة + نسختان عربيتان.
export const THEME_PRESETS = [
  {
    value: "linden",
    name: "Lindén",
    origin: "عالمية · نظافة اسكندنافية",
    description: "أخضر غابات هادئ، ورق فاتح، زوايا ناعمة ومساحات مريحة.",
    swatch: ["#1F6F5C", "#0E2E28", "#F7F5EF", "#14211D"],
    tokens: {
      primary: "#1F6F5C",
      secondary: "#0E2E28",
      background: "#F7F5EF",
      text: "#14211D",
      font_pair: "readex",
      heading_font: "readex",
      font_family: "readex",
      corner_style: "soft",
      section_spacing: "comfortable",
      button_shape: "soft",
      content_width: "standard",
      dark_mode: false,
    },
  },
  {
    value: "merino",
    name: "Merino",
    origin: "عالمية · بوتيك دافئ",
    description: "بني صوف دافئ وذهبي هادئ على خلفية كريمية، زوايا حادّة وأنيقة.",
    swatch: ["#9A6B3F", "#3D2B1F", "#FBF7F0", "#2A211A"],
    tokens: {
      primary: "#9A6B3F",
      secondary: "#3D2B1F",
      background: "#FBF7F0",
      text: "#2A211A",
      font_pair: "almarai_amiri",
      heading_font: "amiri",
      font_family: "almarai",
      corner_style: "sharp",
      section_spacing: "spacious",
      button_shape: "sharp",
      content_width: "narrow",
      dark_mode: false,
    },
  },
  {
    value: "nocturne",
    name: "Nocturne",
    origin: "عالمية · داكن فاخر",
    description: "أسود عميق وذهبي متوهّج، تباين عالٍ ومساحات واسعة.",
    swatch: ["#C9A227", "#0B0B0F", "#0B0B0F", "#F2EFE9"],
    tokens: {
      primary: "#C9A227",
      secondary: "#17171E",
      background: "#0B0B0F",
      text: "#F2EFE9",
      font_pair: "plex",
      heading_font: "plex",
      font_family: "plex",
      corner_style: "sharp",
      section_spacing: "spacious",
      button_shape: "sharp",
      content_width: "wide",
      dark_mode: true,
    },
  },
  {
    value: "souq",
    name: "سوق",
    origin: "عربية · تجارة شعبية",
    description: "برتقالي محروق وألوان ترابية، أزرار ناعمة وحركة تجارية واضحة.",
    swatch: ["#C2410C", "#7C2D12", "#FFFBF5", "#231A14"],
    tokens: {
      primary: "#C2410C",
      secondary: "#7C2D12",
      background: "#FFFBF5",
      text: "#231A14",
      font_pair: "cairo_kufi",
      heading_font: "kufi",
      font_family: "cairo",
      corner_style: "crisp",
      section_spacing: "comfortable",
      button_shape: "soft",
      content_width: "standard",
      dark_mode: false,
    },
  },
  {
    value: "nawar",
    name: "نوّار",
    origin: "عربية · نعناع عصري",
    description: "فيروزي منعش على خلفية نعناعية، زوايا دائرية وأزرار كبسولية.",
    swatch: ["#0F766E", "#134E4A", "#F4FAF8", "#0F2622"],
    tokens: {
      primary: "#0F766E",
      secondary: "#134E4A",
      background: "#F4FAF8",
      text: "#0F2622",
      font_pair: "tajawal_cairo",
      heading_font: "tajawal",
      font_family: "cairo",
      corner_style: "round",
      section_spacing: "comfortable",
      button_shape: "pill",
      content_width: "narrow",
      dark_mode: false,
    },
  },
];

export const presetMeta = (value) => THEME_PRESETS.find((preset) => preset.value === value) || null;

const HEX = /^#[0-9a-fA-F]{6}$/;
const safeHex = (value, fallback = "") => (HEX.test(String(value || "")) ? String(value) : fallback);

// التصميم كما هو محفوظ على المتجر.
export function designFromStore(store = {}) {
  const appearance = store.appearance && typeof store.appearance === "object" ? store.appearance : {};
  return {
    primary: safeHex(store.primary_color, "#0F766E"),
    secondary: safeHex(store.secondary_color, "#134E4A"),
    background: safeHex(store.background_color, "#FFFFFF"),
    text: safeHex(appearance.text, "#111318"),
    font_pair: fontPairMeta(appearance.font_pair)?.value || "",
    font_family: store.font_family || "plex",
    heading_font: appearance.heading_font || "auto",
    corner_style: store.corner_style || "auto",
    section_spacing: store.section_spacing || "comfortable",
    button_shape: store.button_shape || "auto",
    content_width: appearance.content_width || "standard",
    dark_mode: appearance.dark_mode === true,
  };
}

// معاينة مصغّرة للسمة قبل تطبيقها: أنماط آمنة فقط.
export function presetPreviewStyle(tokens = {}) {
  return {
    "--p-primary": safeHex(tokens.primary, "#0F766E"),
    "--p-secondary": safeHex(tokens.secondary, "#134E4A"),
    "--p-bg": safeHex(tokens.background, "#FFFFFF"),
    "--p-ink": safeHex(tokens.text, "#111318"),
    fontFamily: fontStack(tokens.font_family),
    backgroundColor: safeHex(tokens.background, "#FFFFFF"),
    color: safeHex(tokens.text, "#111318"),
  };
}

export const radiusPreview = (value) =>
  value === "sharp" ? "0px" : value === "crisp" ? "4px" : value === "round" ? "18px" : "10px";

export const buttonPreview = (value) =>
  value === "pill" ? "999px" : value === "sharp" ? "0px" : value === "soft" ? "12px" : "8px";

export const tokensFromDesign = (design) => ({
  primary: safeHex(design.primary, "#0F766E"),
  secondary: safeHex(design.secondary, "#134E4A"),
  background: safeHex(design.background, "#FFFFFF"),
  text: safeHex(design.text, "#111318"),
  font_pair: fontPairMeta(design.font_pair)?.value || "",
  heading_font: design.heading_font || "auto",
  font_family: design.font_family || "plex",
  corner_style: design.corner_style || "auto",
  section_spacing: design.section_spacing || "comfortable",
  button_shape: design.button_shape || "auto",
  content_width: design.content_width || "standard",
  dark_mode: design.dark_mode === true,
});