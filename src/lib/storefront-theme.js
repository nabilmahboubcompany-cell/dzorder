// Storefront themes. Colors come from the database, so they are validated as
// plain hex values and applied as CSS variables (never as raw HTML/CSS).
// The template supplies structure (hero / cards / header / radius); the theme
// fields supply the merchant's own colors and font.
import { PRINT_TEMPLATES, templateMeta } from "@/lib/store-templates";

export const isPrintTemplate = (template) => PRINT_TEMPLATES.includes(String(template || ""));

export const DEFAULT_COLORS = {
  modern_minimal: { primary: "#0F766E", secondary: "#0B3B36", background: "#FFFFFF" },
  elegant_boutique: { primary: "#9A6B3F", secondary: "#3D2B1F", background: "#FBF8F3" },
  professional_commerce: { primary: "#1D4ED8", secondary: "#0F172A", background: "#F3F6FB" },
  dawn_classic: { primary: "#111827", secondary: "#1F2937", background: "#FFFFFF" },
  bold_editorial: { primary: "#B4341F", secondary: "#111827", background: "#FBF7F1" },
};

export const STORE_THEMES = [
  {
    value: "modern_minimal",
    label: "عصري بسيط",
    description: "مساحات بيضاء واسعة، بطاقات هادئة وصور كبيرة. مناسب للأزياء والإكسسوارات.",
    accent: "#0F766E",
  },
  {
    value: "elegant_boutique",
    label: "بوتيك أنيق",
    description: "ألوان دافئة، عناوين بارزة وصور طولية. مناسب للمجوهرات والعطور والمنتجات الراقية.",
    accent: "#9A6B3F",
  },
  {
    value: "professional_commerce",
    label: "تجارة احترافية",
    description: "واجهة منظّمة غنية بالمعلومات مع شريط تواصل. مناسب للمتاجر متعددة الأقسام.",
    accent: "#1D4ED8",
  },
  {
    value: "dawn_classic",
    label: "كلاسيك راقٍ",
    description: "مستوحى من قالب Dawn مفتوح المصدر: أبيض وأسود، صورة كبيرة وخطوط هادئة. الأفضل للعلامات النظيفة.",
    accent: "#111827",
  },
  {
    value: "bold_editorial",
    label: "تحريري جسور",
    description: "عناوين ضخمة وتباين عالٍ وألوان دافئة. مناسب للعروض الموسمية والمنتجات الجريئة.",
    accent: "#B4341F",
  },
];

export const HEADER_STYLES = [
  { value: "auto", label: "حسب القالب" },
  { value: "classic", label: "شريط قياسي" },
  { value: "centered", label: "شعار في الوسط" },
  { value: "compact", label: "شريط مصغّر" },
];

// شكل الترويسة: طبقة مستقلة عن ترتيب العناصر (header_style).
export const HEADER_SHAPES = [
  { value: "auto", label: "حسب القالب" },
  { value: "solid", label: "صلبة" },
  { value: "glass", label: "شفافة ضبابية" },
  { value: "floating", label: "عائمة" },
  { value: "minimal", label: "بلا خلفية" },
];

// شكل التذييل: ترتيب المحتوى داخل التذييل.
export const FOOTER_SHAPES = [
  { value: "auto", label: "حسب القالب" },
  { value: "columns", label: "ثلاثة أعمدة" },
  { value: "centered", label: "وسط" },
  { value: "minimal", label: "مختصر" },
];

export const GRID_GAPS = [
  { value: "tight", label: "ضيق" },
  { value: "normal", label: "عادي" },
  { value: "loose", label: "واسع" },
];

export const CONTENT_WIDTHS = [
  { value: "narrow", label: "مريح" },
  { value: "standard", label: "قياسي" },
  { value: "wide", label: "واسع" },
];

export const CARD_LAYOUTS = [
  { value: "grid", label: "شبكة بطاقات" },
  { value: "list", label: "صفوف أفقية" },
  { value: "showcase", label: "واجهة عرض كبيرة" },
];

export const BUTTON_SHAPES = [
  { value: "auto", label: "حسب القالب" },
  { value: "sharp", label: "حادّة" },
  { value: "soft", label: "ناعمة" },
  { value: "pill", label: "دائرية" },
];

export const CHECKOUT_MODES = [
  { value: "cart", label: "سلة ثم الدفع" },
  { value: "direct", label: "الدفع في صفحة المنتج" },
];

// Fine tuning on top of a template. "auto" keeps the template's own choice.
export const CORNER_STYLES = [
  { value: "auto", label: "حسب القالب" },
  { value: "sharp", label: "حادّة" },
  { value: "crisp", label: "خفيفة" },
  { value: "soft", label: "ناعمة" },
  { value: "round", label: "دائرية" },
];

export const SECTION_SPACINGS = [
  { value: "compact", label: "مضغوط" },
  { value: "comfortable", label: "متوازن" },
  { value: "spacious", label: "واسع" },
];

export const IMAGE_RATIOS = [
  { value: "auto", label: "حسب القالب" },
  { value: "square", label: "مربّع" },
  { value: "portrait", label: "طولي 3:4" },
  { value: "landscape", label: "عريض 4:3" },
];

export const HEADING_SCALES = [
  { value: "small", label: "صغير" },
  { value: "medium", label: "متوسط" },
  { value: "large", label: "كبير" },
];

// تخطيط الواجهة وشكل البطاقة: يأتيان من القالب، ويقدر التاجر يبدّلهما
// من البويلدر عبر appearance.hero_style / appearance.card_style.
export const HERO_STYLES = [
  { value: "auto", label: "حسب القالب" },
  { value: "horizon", label: "Horizon — تحريري" },
  { value: "split", label: "صورة ونص" },
  { value: "editorial", label: "تحريري موسّط" },
  { value: "minimal", label: "بسيط" },
  { value: "spotlight", label: "دائرة ضوء" },
  { value: "luxe", label: "فخم" },
  { value: "block", label: "كتلة لونية" },
  { value: "market", label: "سوق" },
  { value: "mosaic", label: "فسيفساء" },
  { value: "tech", label: "تقني" },
  { value: "techline", label: "خط تقني" },
  { value: "fresh", label: "طبيعي" },
  { value: "aura", label: "هالة ذهبية" },
  { value: "pulse", label: "رياضي" },
  { value: "maison", label: "ديكور" },
  { value: "parcel", label: "وصل شحن" },
  { value: "waybill", label: "بوليصة تسليم" },
  { value: "route", label: "مسار الطلب" },
];
export const HERO_STYLE_VALUES = HERO_STYLES.map((style) => style.value);

export const CARD_STYLES = [
  { value: "auto", label: "حسب القالب" },
  { value: "plain", label: "بلا إطار" },
  { value: "bordered", label: "بحدود" },
  { value: "editorial", label: "تحريري" },
  { value: "overlay", label: "صورة كاملة" },
  { value: "tile", label: "مربّع" },
  { value: "stamp", label: "بختم" },
  { value: "carton", label: "كرتون" },
];
export const CARD_STYLE_VALUES = CARD_STYLES.map((style) => style.value);

export const CORNER_VALUES = CORNER_STYLES.map((style) => style.value);
export const SPACING_VALUES = SECTION_SPACINGS.map((spacing) => spacing.value);
export const IMAGE_RATIO_VALUES = IMAGE_RATIOS.map((ratio) => ratio.value);
export const HEADING_SCALE_VALUES = HEADING_SCALES.map((scale) => scale.value);

// Arabic-first families already loaded by the app shell.
export const STORE_FONTS = [
  { value: "plex", label: "IBM Plex Sans Arabic", stack: '"IBM Plex Sans Arabic", system-ui, sans-serif' },
  { value: "tajawal", label: "Tajawal", stack: '"Tajawal", "IBM Plex Sans Arabic", sans-serif' },
  { value: "cairo", label: "Cairo", stack: '"Cairo", "IBM Plex Sans Arabic", sans-serif' },
  { value: "readex", label: "Readex Pro", stack: '"Readex Pro", "IBM Plex Sans Arabic", sans-serif' },
  { value: "almarai", label: "Almarai", stack: '"Almarai", "IBM Plex Sans Arabic", sans-serif' },
  { value: "rubik", label: "Rubik", stack: '"Rubik", "IBM Plex Sans Arabic", sans-serif' },
  { value: "kufi", label: "Noto Kufi Arabic", stack: '"Noto Kufi Arabic", "IBM Plex Sans Arabic", sans-serif' },
  { value: "amiri", label: "Amiri — نسخي", stack: '"Amiri", "IBM Plex Sans Arabic", serif' },
];

export const FONT_VALUES = STORE_FONTS.map((font) => font.value);

// خط العناوين مستقل عن خط النص؛ "auto" يعني نفس خط المتجر.
export const HEADING_FONTS = [{ value: "auto", label: "نفس خط المتجر" }, ...STORE_FONTS];

export const HEADING_FONT_VALUES = HEADING_FONTS.map((font) => font.value);

export const HEADER_SHAPE_VALUES = HEADER_SHAPES.map((shape) => shape.value);
export const FOOTER_SHAPE_VALUES = FOOTER_SHAPES.map((shape) => shape.value);
export const GRID_GAP_VALUES = GRID_GAPS.map((gap) => gap.value);
export const CONTENT_WIDTH_VALUES = CONTENT_WIDTHS.map((width) => width.value);

const HEX = /^#[0-9a-fA-F]{6}$/;

export const isHex = (value) => HEX.test(String(value || "").trim());

export const sanitizeHex = (value, fallback) => (isHex(value) ? String(value).trim() : fallback);

export const themeMeta = (key) => STORE_THEMES.find((theme) => theme.value === key) || STORE_THEMES[0];

export const fontMeta = (key) => STORE_FONTS.find((font) => font.value === key) || STORE_FONTS[0];

export function resolveStoreTheme(store) {
  const template = templateMeta(store?.template);
  const key = STORE_THEMES.some((theme) => theme.value === store?.theme) ? store.theme : "modern_minimal";
  const layout = ["grid", "list", "showcase"].includes(store?.card_layout)
    ? store.card_layout
    : template.layout;
  const font = fontMeta(store?.font_family || template.font);
  const corner = CORNER_VALUES.includes(store?.corner_style) ? store.corner_style : "auto";
  const appearance = store?.appearance && typeof store.appearance === "object" ? store.appearance : {};
  const secondary = sanitizeHex(store?.secondary_color, template.colors.secondary);
  const heading = appearance.heading_font && appearance.heading_font !== "auto" ? fontMeta(appearance.heading_font) : null;
  // الوضع الليلي: أسطح داكنة ونص فاتح مع الحفاظ على اللون الأساسي للعلامة.
  const dark = appearance.dark_mode === true;
  const heroStyle =
    HERO_STYLE_VALUES.includes(appearance.hero_style) && appearance.hero_style !== "auto"
      ? appearance.hero_style
      : template.hero;
  const cardStyle =
    CARD_STYLE_VALUES.includes(appearance.card_style) && appearance.card_style !== "auto"
      ? appearance.card_style
      : template.card;
  return {
    key,
    meta: themeMeta(key),
    template: template.value,
    hero: heroStyle,
    card: cardStyle,
    header:
      store?.header_style && store.header_style !== "auto" && HEADER_STYLES.some((style) => style.value === store.header_style)
        ? store.header_style
        : template.header,
    radius: corner === "auto" ? template.radius : corner,
    corner,
    spacing: SPACING_VALUES.includes(store?.section_spacing) ? store.section_spacing : "comfortable",
    imageRatio: IMAGE_RATIO_VALUES.includes(store?.image_ratio) ? store.image_ratio : "auto",
    headingScale: HEADING_SCALE_VALUES.includes(store?.heading_scale) ? store.heading_scale : "medium",
    layout,
    buttonShape: BUTTON_SHAPES.some((shape) => shape.value === store?.button_shape) ? store.button_shape : "auto",
    // تجربة الشراء: التاجر يقرر السلة، الفورم في صفحة المنتج، ومحدّد الكمية.
    // إن أطفأ الاثنين معاً نُبقي الفورم في صفحة المنتج حتى يبقى المتجر قابلاً للبيع.
    checkout: store?.checkout_mode === "direct" ? "direct" : "cart",
    hasCart: store?.checkout_mode !== "direct",
    quickCheckout: store?.quick_checkout_enabled !== false || store?.checkout_mode === "direct",
    quantitySelector: store?.quantity_selector_enabled !== false,
    font: font.value,
    fontStack: font.stack,
    headingStack: heading ? heading.stack : font.stack,
    primary: sanitizeHex(store?.primary_color, template.colors.primary),
    secondary,
    background: dark ? "#0B0F14" : sanitizeHex(store?.background_color, template.colors.background),
    dark,
    footerNote: String(appearance.footer_note || "").slice(0, 200),
    showWhatsapp: appearance.show_whatsapp !== false,
    showMessenger: appearance.show_messenger === true,
    messengerLink: String(appearance.messenger_link || ""),
    showCall: appearance.show_call === true,
    backToTop: appearance.back_to_top !== false,
    // ألوان العناصر — قيم محقّقة دائماً، وما لم يختره التاجر يتبع القالب.
    headerBg: dark ? "#0B0F14" : sanitizeHex(appearance.header_bg, "#ffffff"),
    headerText: dark ? "#E9EDF2" : sanitizeHex(appearance.header_text, "#111318"),
    footerBg: dark ? "#0B0F14" : sanitizeHex(appearance.footer_bg, secondary),
    footerText: dark ? "#C7CFD8" : sanitizeHex(appearance.footer_text, "#ffffff"),
    cardColor: dark ? "#121820" : sanitizeHex(appearance.card, "#ffffff"),
    textColor: dark ? sanitizeHex(appearance.text, "#E9EDF2") : sanitizeHex(appearance.text, "#111318"),
    mutedColor: dark ? "#9AA6B2" : sanitizeHex(appearance.muted, "#474d57"),
    gridGap: GRID_GAP_VALUES.includes(appearance.grid_gap) ? appearance.grid_gap : "normal",
    contentWidth: CONTENT_WIDTH_VALUES.includes(appearance.content_width) ? appearance.content_width : "standard",
    headerShape: HEADER_SHAPE_VALUES.includes(appearance.header_shape) ? appearance.header_shape : "auto",
    footerShape: FOOTER_SHAPE_VALUES.includes(appearance.footer_shape) ? appearance.footer_shape : "auto",
    // D2: قائمة الدرج، خلفية الهيرو، أيقونة الموقع، وألوان السطح والحدود من السمة المطبّقة.
    navMode: appearance.nav_mode === "drawer" ? "drawer" : "inline",
    footerLayout: ["columns", "links", "contact"].includes(appearance.footer_layout) ? appearance.footer_layout : "columns",
    heroMediaType: ["image", "video"].includes(appearance.hero_media_type) ? appearance.hero_media_type : "none",
    heroMediaUrl: String(appearance.hero_media_url || "").slice(0, 500),
    faviconUrl: String(appearance.favicon_url || "").slice(0, 500),
    surfaceAlt: dark ? "#121820" : sanitizeHex(appearance.surface, "#f1f2f4"),
    borderColor: dark ? "#202933" : sanitizeHex(appearance.border, "#dfe2e6"),
  };
}

export const CONTENT_MAX_WIDTH = { narrow: "60rem", standard: "72rem", wide: "88rem" };

export const themeStyle = (theme) => ({
  "--shop-primary": theme.primary,
  "--shop-secondary": theme.secondary,
  "--shop-bg": theme.background,
  "--shop-ink": theme.textColor,
  "--shop-muted": theme.mutedColor,
  "--shop-card": theme.cardColor,
  "--shop-header-bg": theme.headerBg,
  "--shop-header-text": theme.headerText,
  "--shop-footer-bg": theme.footerBg,
  "--shop-footer-text": theme.footerText,
  "--shop-container": CONTENT_MAX_WIDTH[theme.contentWidth] || CONTENT_MAX_WIDTH.standard,
  "--shop-surface-alt": theme.surfaceAlt || (theme.dark ? "#121820" : "#f1f2f4"),
  "--shop-border": theme.borderColor || (theme.dark ? "#202933" : "#dfe2e6"),
  "--font-display": theme.headingStack,
  backgroundColor: theme.background,
  fontFamily: theme.fontStack,
});

const BOUTIQUE = ["elegant_boutique"];
const RICH = ["professional_commerce", "bold_editorial"];

export const gridClassFor = (theme) => {
  // تباعد المنتجات: يضبط الفجوة بين البطاقات في كل القوالب.
  const gapOverride =
    theme?.gridGap === "tight" ? "gap-2.5" : theme?.gridGap === "loose" ? "gap-6" : null;
  const gap = (fallback) => gapOverride || fallback;
  if (isPrintTemplate(theme.template)) {
    if (theme.layout === "list") return `grid ${gap("gap-2.5")}`;
    if (theme.layout === "showcase") return `grid ${gap("gap-3")} sm:grid-cols-2`;
    return `grid ${gap("gap-3")} sm:grid-cols-2 lg:grid-cols-4`;
  }
  if (BOUTIQUE.includes(theme.key)) {
    return theme.layout === "list" ? `grid ${gap("gap-5")}` : `grid ${gap("gap-5")} sm:grid-cols-2 lg:grid-cols-3`;
  }
  if (RICH.includes(theme.key)) {
    if (theme.layout === "list") return `grid ${gap("gap-3")}`;
    if (theme.layout === "showcase") return `grid ${gap("gap-4")} sm:grid-cols-2`;
    return `grid ${gap("gap-4")} sm:grid-cols-2 lg:grid-cols-4`;
  }
  if (theme.layout === "list") return `grid ${gap("gap-3")}`;
  if (theme.layout === "showcase") return `grid ${gap("gap-4")} sm:grid-cols-2`;
  return `grid ${gap("gap-4")} sm:grid-cols-2 lg:grid-cols-4`;
};

export const headerClassFor = (theme) =>
  isPrintTemplate(theme.template)
    ? "sticky top-0 z-30 border-b border-[#dfe2e6] bg-white"
    : theme.key === "elegant_boutique"
    ? "sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur"
    : theme.key === "professional_commerce"
      ? "sticky top-0 z-30 border-b border-black/10 bg-white/95 backdrop-blur"
      : "sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur";

export const heroClassFor = (theme) =>
  BOUTIQUE.includes(theme.key)
    ? "h-52 sm:h-64"
    : RICH.includes(theme.key)
      ? "h-36 sm:h-44"
      : theme.key === "dawn_classic"
        ? "h-44 sm:h-56"
        : "h-40 sm:h-56";

// Template radius applied to cards, media and buttons.
export const radiusClassFor = (theme) => {
  if (theme?.radius === "crisp") return "rounded-[6px]";
  if (theme?.radius === "sharp") return "rounded-none";
  if (theme?.radius === "round") return "rounded-3xl";
  return "rounded-2xl";
};

export const mediaRadiusClassFor = (theme) => {
  if (theme?.radius === "crisp") return "rounded-[3px]";
  if (theme?.radius === "sharp") return "rounded-none";
  if (theme?.radius === "round") return "rounded-2xl";
  return "rounded-xl";
};

// Product media ratio. "auto" keeps whatever the template's card uses.
export const imageAspectClassFor = (theme, fallback = "aspect-square") => {
  const ratio = theme?.imageRatio;
  if (ratio === "portrait") return "aspect-[3/4]";
  if (ratio === "landscape") return "aspect-[4/3]";
  if (ratio === "square") return "aspect-square";
  return fallback;
};

// Art direction for a template. Every template keeps the same content and
// controls; these tokens change shape, weight and rhythm so each storefront
// reads as its own designed surface rather than a recoloured copy.
export function lookFor(theme) {
  const crisp = theme?.radius === "crisp";
  const sharp = theme?.radius === "sharp";
  const round = theme?.radius === "round";
  const wocart = isPrintTemplate(theme?.template);
  const boutique = theme?.key === "elegant_boutique";
  const shape = theme?.buttonShape;
  const spacing = theme?.spacing || "comfortable";
  const scale = theme?.headingScale || "medium";
  const btn =
    shape === "pill"
      ? "rounded-full"
      : shape === "sharp"
        ? "rounded-none"
        : shape === "soft"
          ? "rounded-xl"
          : crisp
            ? "rounded-[4px]"
            : sharp
              ? "rounded-none"
              : round
                ? "rounded-full"
                : "rounded-xl";

  return {
    wocart,
    boutique,
    btn,
    chip: crisp ? "rounded-[3px]" : sharp ? "rounded-none" : "rounded-full",
    card: wocart ? "border border-[#dfe2e6]" : "border border-black/[0.07]",
    cardHover: wocart
      ? ""
      : "transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_45px_-30px_rgba(17,19,24,0.55)]",
    eyebrow: cn2("text-[10px] font-semibold uppercase tracking-[0.26em]", wocart ? "text-[#5f656f]" : "text-black/40"),
    heading: cn2(
      "font-display font-bold tracking-tight",
      scale === "small"
        ? "text-[1.35rem] leading-[1.3] sm:text-[1.6rem]"
        : scale === "large"
          ? "text-[1.95rem] leading-[1.2] sm:text-[2.55rem]"
          : boutique
            ? "text-[1.7rem] leading-[1.25] sm:text-[2.15rem]"
            : wocart
              ? "text-[1.55rem] leading-[1.3] sm:text-[1.9rem]"
              : "text-[1.6rem] leading-[1.3] sm:text-[2rem]",
    ),
    section:
      spacing === "compact"
        ? "py-7 sm:py-9"
        : spacing === "spacious"
          ? "py-16 sm:py-24"
          : wocart
            ? "py-9 sm:py-12"
            : "py-12 sm:py-16",
    ink: "text-[color:var(--shop-ink)]",
    muted: "text-[color:var(--shop-muted)]",
    line: wocart ? "border-[#dfe2e6]" : "border-black/[0.07]",
    surface: wocart ? "bg-[#f1f2f4]" : "bg-black/[0.03]",
    badge: crisp ? "rounded-[2px]" : "rounded-full",
  };
}

const cn2 = (...values) => values.filter(Boolean).join(" ");