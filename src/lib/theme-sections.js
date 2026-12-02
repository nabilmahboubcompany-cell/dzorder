// Theme sections: the editable catalog of every storefront page surface
// (home, product page, landing page). A page document is
// { version, sections: [{ id, type, values }] } — every value is a closed
// format (text, image URL, option, toggle, number, list), so a saved document
// can never inject markup or CSS into a storefront.

import { resolveLandingDesign } from "@/lib/landing-designs";
import { EXTRA_DEFINITIONS } from "@/lib/theme-sections-extra";
import { T1_DEFINITIONS } from "@/lib/theme-sections-t1";

const TEXT_MAX = 200;

// كل قسم يحمل تحكماً بالاستجابة: إخفاء على الهاتف أو على الحاسوب.
const RESPONSIVE_FIELDS = [
  { key: "hide_mobile", label: "إخفاء على الهاتف", kind: "toggle", default: false },
  { key: "hide_desktop", label: "إخفاء على الحاسوب", kind: "toggle", default: false },
];

// تنسيق بصري مستقل عن نوع القسم: خلفية، تباعد، محاذاة، وحركة بسيطة.
export const SECTION_STYLES = {
  background: ["none", "soft", "tint", "ink", "custom"],
  padding: ["none", "compact", "normal", "roomy"],
  align: ["start", "center"],
  animation: ["none", "fade", "zoom", "slide"],
};

export const defaultStyle = () => ({
  background: "none",
  bg_color: "",
  padding: "normal",
  align: "start",
  animation: "none",
});

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function sanitizeStyle(style) {
  const source = style && typeof style === "object" ? style : {};
  const pick = (key, list, fallback) => (list.includes(source[key]) ? source[key] : fallback);
  return {
    background: pick("background", SECTION_STYLES.background, "none"),
    bg_color: HEX_COLOR.test(String(source.bg_color || "")) ? String(source.bg_color) : "",
    padding: pick("padding", SECTION_STYLES.padding, "normal"),
    align: pick("align", SECTION_STYLES.align, "start"),
    animation: pick("animation", SECTION_STYLES.animation, "none"),
  };
}

export const MAX_SECTIONS_PER_PAGE = 20;

export const SURFACES = ["home", "product", "landing"];

export const SURFACE_LABELS = {
  brand: "الهوية والتصميم",
  home: "الصفحة الرئيسية",
  product: "صفحة المنتج",
  landing: "صفحة الهبوط",
};

const headingFields = (defaultTitle) => [
  { key: "title", label: "العنوان", kind: "text", max: 60, default: defaultTitle },
  { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
];

const BASE_DEFINITIONS = [
  {
    type: "hero",
    label: "واجهة الترحيب",
    description: "أول ما يراه الزبون في الصفحة الرئيسية: عنوان، صورة وزر طلب.",
    surfaces: ["home"],
    fields: [
      {
        key: "style",
        label: "النمط",
        kind: "select",
        default: "template",
        options: [
          { value: "template", label: "نمط القالب" },
          { value: "split", label: "صورة بجانب النص" },
          { value: "overlay", label: "صورة بخلفية" },
          { value: "text", label: "نص فقط" },
          { value: "video", label: "فيديو" },
          { value: "product", label: "منتج بطل" },
        ],
      },
      { key: "eyebrow", label: "سطر علوي", kind: "text", max: 40, default: "" },
      { key: "title", label: "العنوان", kind: "text", max: 80, default: "", hint: "اتركه فارغاً لاستخدام اسم المتجر" },
      { key: "subtitle", label: "الوصف", kind: "textarea", max: 240, default: "" },
      { key: "image", label: "الصورة", kind: "image", default: "" },
      { key: "video_url", label: "رابط الفيديو", kind: "text", max: 500, default: "", hint: "لنمط الفيديو: رابط MP4 مباشر." },
      { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: "اطلب الآن" },
    ],
  },
  {
    type: "offer_hero",
    label: "واجهة العرض",
    description: "واجهة صفحة الهبوط: عنوان العرض، الصور، السعر وزر الطلب.",
    surfaces: ["landing"],
    fields: [
      {
        key: "style",
        label: "النمط",
        kind: "select",
        default: "dark",
        options: [
          { value: "dark", label: "داكن فاخر" },
          { value: "light", label: "فاتح هادئ" },
        ],
      },
      { key: "eyebrow", label: "سطر علوي", kind: "text", max: 40, default: "", hint: "اتركه فارغاً لعرض اسم المتجر" },
      { key: "title", label: "العنوان", kind: "text", max: 90, default: "", hint: "اتركه فارغاً لاستخدام عنوان الصفحة" },
      { key: "subtitle", label: "الوصف", kind: "textarea", max: 240, default: "" },
      { key: "image", label: "صورة إضافية", kind: "image", default: "" },
      { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: "اطلب الآن" },
    ],
  },
  {
    type: "buy",
    label: "بطاقة الشراء",
    description: "صور المنتج، السعر، الخيارات والكمية. أساسية في صفحة المنتج.",
    surfaces: ["product"],
    core: true,
    fields: [
      { key: "show_gallery", label: "إظهار معرض الصور", kind: "toggle", default: true },
      { key: "show_share", label: "إظهار أزرار المشاركة", kind: "toggle", default: true },
      { key: "show_trust", label: "إظهار شريط الثقة", kind: "toggle", default: true },
      { key: "description_title", label: "عنوان قسم التفاصيل", kind: "text", max: 40, default: "وصف المنتج" },
    ],
  },
  {
    type: "products",
    label: "شبكة المنتجات",
    description: "منتجات المتجر مع بحث وتصنيفات اختيارية.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...headingFields("منتجاتنا"),
      {
        key: "source",
        label: "المنتجات المعروضة",
        kind: "select",
        default: "all",
        options: [
          { value: "all", label: "كل المنتجات" },
          { value: "featured", label: "المختارة" },
          { value: "best_selling", label: "الأكثر مبيعاً" },
          { value: "new_arrivals", label: "الجديدة" },
        ],
      },
      { key: "limit", label: "أقصى عدد", kind: "number", min: 4, max: 40, default: 12 },
      { key: "show_search", label: "إظهار البحث", kind: "toggle", default: true },
      { key: "show_categories", label: "إظهار التصنيفات", kind: "toggle", default: true },
    ],
  },
  {
    type: "categories",
    label: "الأقسام",
    description: "شبكة أقسام متجرك، وصورة كل قسم من منتجاتها الحقيقية.",
    surfaces: ["home"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 60, default: "" },
      { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
      {
        key: "columns",
        label: "عدد الأعمدة",
        kind: "select",
        default: "3",
        options: [
          { value: "2", label: "عمودان" },
          { value: "3", label: "ثلاثة أعمدة" },
          { value: "4", label: "أربعة أعمدة" },
        ],
      },
      { key: "limit", label: "أقصى عدد", kind: "number", min: 2, max: 12, default: 6 },
      { key: "show_count", label: "إظهار عدد المنتجات", kind: "toggle", default: true },
    ],
  },
  {
    type: "bestsellers",
    label: "الأكثر مبيعاً",
    description: "منتجات مرتّبة حسب الكميات المسجّلة في طلباتك الحقيقية.",
    surfaces: ["home"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 60, default: "" },
      { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
      { key: "limit", label: "أقصى عدد", kind: "number", min: 3, max: 12, default: 8 },
    ],
  },
  {
    type: "testimonials",
    label: "آراء الزبائن",
    description: "تقييمات موافق عليها من زبائن متجرك، بنجومهم الحقيقية.",
    surfaces: ["home"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 60, default: "" },
      { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
      { key: "limit", label: "أقصى عدد", kind: "number", min: 3, max: 12, default: 6 },
    ],
  },
  {
    type: "banner",
    label: "بانر عرض",
    description: "شريط بصورة كبيرة لعرض أو تخفيضات.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...headingFields("عرض خاص"),
      { key: "image", label: "الصورة", kind: "image", default: "" },
      { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: "تسوّق الآن" },
      {
        key: "cta_href",
        label: "وجهة الزر",
        kind: "select",
        default: "#products",
        options: [
          { value: "#products", label: "المنتجات" },
          { value: "#product-order", label: "نموذج الطلب" },
          { value: "/track", label: "تتبع الطلب" },
        ],
      },
    ],
  },
  {
    type: "benefits",
    label: "المزايا",
    description: "أسباب الشراء من متجرك في بطاقات قصيرة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...headingFields("لماذا تشتري منا"),
      {
        key: "items",
        label: "البطاقات",
        kind: "items",
        max: 6,
        itemFields: [
          { key: "title", label: "العنوان", max: 40 },
          { key: "text", label: "الوصف", max: 120 },
        ],
        default: [
          { title: "الدفع عند الاستلام", text: "تدفع بعد أن تستلم طلبك وتتأكد منه." },
          { title: "توصيل لكل الولايات", text: "نرسل طلبك إلى بابك أينما كنت." },
          { title: "خدمة زبائن", text: "نجيب على أسئلتك قبل وبعد الشراء." },
        ],
      },
    ],
  },
  {
    type: "media_text",
    label: "صورة ونص",
    description: "صورة كبيرة بجانب نص تفصيلي ونقاط مختصرة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "image", label: "الصورة", kind: "image", default: "" },
      { key: "eyebrow", label: "سطر علوي", kind: "text", max: 40, default: "" },
      { key: "title", label: "العنوان", kind: "text", max: 70, default: "تفاصيل المنتج" },
      { key: "body", label: "النص", kind: "textarea", max: 700, default: "" },
      {
        key: "image_side",
        label: "موضع الصورة",
        kind: "select",
        default: "start",
        options: [
          { value: "start", label: "الصورة أولاً" },
          { value: "end", label: "النص أولاً" },
        ],
      },
      {
        key: "items",
        label: "نقاط مختصرة",
        kind: "items",
        max: 5,
        itemFields: [{ key: "text", label: "النقطة", max: 110 }],
        default: [],
      },
    ],
  },
  {
    type: "cta",
    label: "دعوة للطلب",
    description: "شريط بارز بلون المتجر يدفع الزبون إلى الطلب.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...headingFields("جاهز للطلب؟"),
      { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: "اطلب الآن" },
      {
        key: "style",
        label: "النمط",
        kind: "select",
        default: "solid",
        options: [
          { value: "solid", label: "لون المتجر" },
          { value: "soft", label: "هادئ" },
        ],
      },
    ],
  },
  {
    type: "faq",
    label: "الأسئلة الشائعة",
    description: "أسئلة وأجوبة تقلّل تردد الزبون.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 60, default: "أسئلة شائعة" },
      {
        key: "items",
        label: "الأسئلة",
        kind: "items",
        max: 10,
        itemFields: [
          { key: "question", label: "السؤال", max: 120 },
          { key: "answer", label: "الجواب", max: 400 },
        ],
        default: [
          { question: "كيف أطلب؟", answer: "اختر المنتج، املأ الاسم والهاتف والولاية، وسنتصل بك لتأكيد الطلب." },
          { question: "هل الدفع عند الاستلام؟", answer: "نعم، تدفع نقداً عند استلام الطلب." },
        ],
      },
    ],
  },
  {
    type: "reviews",
    label: "تقييمات الزبائن",
    description: "تقييمات حقيقية موافق عليها من زبائن هذا المنتج.",
    surfaces: ["product"],
    fields: [{ key: "title", label: "العنوان", kind: "text", max: 40, default: "تقييمات الزبائن" }],
  },
  {
    type: "text",
    label: "نص حر",
    description: "فقرة تعريفية أو تفاصيل سياسة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 60, default: "عن المتجر" },
      { key: "body", label: "النص", kind: "textarea", max: 900, default: "" },
    ],
  },
  {
    type: "order_form",
    label: "نموذج الطلب",
    description: "استمارة الطلب مع الدفع عند الاستلام. أساسية في صفحة الهبوط.",
    surfaces: ["product", "landing"],
    core: true,
    fields: [
      { key: "title", label: "عنوان النموذج", kind: "text", max: 50, default: "" },
      { key: "subtitle", label: "وصف النموذج", kind: "textarea", max: 140, default: "" },
    ],
  },
];

// الدمج: الأقسام الأساسية + الموسّعة، وكلها تحمل حقلي الاستجابة.
export const SECTION_DEFINITIONS = [...BASE_DEFINITIONS, ...EXTRA_DEFINITIONS, ...T1_DEFINITIONS].map((definition) => ({
  ...definition,
  fields: [...definition.fields, ...RESPONSIVE_FIELDS],
}));

export const SECTION_TYPES = SECTION_DEFINITIONS.map((definition) => definition.type);

export const sectionDefinition = (type) => SECTION_DEFINITIONS.find((item) => item.type === type) || null;

export const definitionsFor = (surface) =>
  SECTION_DEFINITIONS.filter((definition) => definition.surfaces.includes(surface));

const coreTypesFor = (surface) => definitionsFor(surface).filter((definition) => definition.core).map((definition) => definition.type);

export const fieldDefault = (field) => (field.kind === "items" ? (field.default || []).map((item) => ({ ...item })) : field.default);

export function emptyValues(type) {
  const definition = sectionDefinition(type);
  if (!definition) return {};
  const values = {};
  definition.fields.forEach((field) => {
    values[field.key] = fieldDefault(field);
  });
  return values;
}

export const newSectionId = () => `s_${Math.random().toString(36).slice(2, 9)}`;

export function createSection(type, values) {
  const definition = sectionDefinition(type);
  if (!definition) return null;
  return {
    id: newSectionId(),
    type: definition.type,
    values: { ...emptyValues(type), ...(values || {}) },
    style: defaultStyle(),
    hidden: false,
  };
}

// قسم فارغ: نفس البنية بلا نصوص أو صور — ليبني التاجر محتواه من الصفر.
export function blankSection(type) {
  const section = createSection(type);
  if (!section) return null;
  const definition = sectionDefinition(type);
  definition.fields.forEach((field) => {
    if (field.kind === "text" || field.kind === "textarea" || field.kind === "image") {
      section.values[field.key] = "";
    } else if (field.kind === "items") {
      section.values[field.key] = [];
    }
  });
  return section;
}

const isSafeUrl = (value) => /^(https?:\/\/|\/)[^\s"'<>]*$/i.test(String(value || "").trim());

export function sanitizeValues(type, values) {
  const definition = sectionDefinition(type);
  if (!definition) return null;
  const source = values && typeof values === "object" ? values : {};
  const clean = {};
  definition.fields.forEach((field) => {
    const raw = source[field.key];
    if (field.kind === "text" || field.kind === "textarea") {
      clean[field.key] = String(raw ?? "").slice(0, field.max || TEXT_MAX);
    } else if (field.kind === "select") {
      clean[field.key] = field.options.some((option) => option.value === raw) ? raw : field.default;
    } else if (field.kind === "toggle") {
      clean[field.key] = raw === undefined ? field.default : Boolean(raw);
    } else if (field.kind === "number") {
      const number = Number(raw);
      clean[field.key] = Number.isFinite(number)
        ? Math.min(field.max, Math.max(field.min, Math.round(number)))
        : field.default;
    } else if (field.kind === "date") {
      clean[field.key] = /^\d{4}-\d{2}-\d{2}$/.test(String(raw || "")) ? String(raw) : "";
    } else if (field.kind === "image") {
      clean[field.key] = isSafeUrl(raw) ? String(raw).trim().slice(0, 700) : "";
    } else if (field.kind === "items") {
      const list = Array.isArray(raw) ? raw.slice(0, field.max) : [];
      clean[field.key] = list
        .map((item) => {
          const row = {};
          field.itemFields.forEach((itemField) => {
            row[itemField.key] = String(item?.[itemField.key] ?? "").slice(0, itemField.max || TEXT_MAX);
          });
          return row;
        })
        .filter((row) => Object.values(row).some((value) => String(value).trim()));
    }
  });
  return clean;
}

export function sanitizeSection(section) {
  const definition = sectionDefinition(section?.type);
  if (!definition) return null;
  const values = sanitizeValues(definition.type, section?.values);
  if (!values) return null;
  return {
    id: typeof section?.id === "string" && section.id ? section.id.slice(0, 40) : newSectionId(),
    type: definition.type,
    values,
    style: sanitizeStyle(section?.style),
    hidden: section?.hidden === true,
  };
}

// Per-template starting layout for the home page. A store that never edited its
// page gets the layout its template was designed around.
const TEMPLATE_LAYOUTS = {
  atelier: ["hero", "categories", "products", "bestsellers", "benefits"],
  mono: ["hero", "products", "categories", "benefits"],
  nova: ["hero", "categories", "products", "bestsellers", "benefits"],
  bloom: ["hero", "banner", "categories", "products", "testimonials", "benefits"],
  souq: ["hero", "categories", "products", "bestsellers", "benefits"],
  pop: ["banner", "categories", "products", "benefits"],
  craft: ["hero", "products", "categories", "testimonials", "benefits"],
  impact: ["hero", "products", "bestsellers", "faq", "benefits"],
  runway: ["banner", "products", "categories", "bestsellers", "benefits"],
  express: ["hero", "products", "bestsellers", "benefits"],
  aura: ["hero", "products", "categories", "testimonials", "benefits"],
  pulse: ["hero", "categories", "products", "bestsellers", "benefits"],
  maison: ["hero", "products", "categories", "testimonials", "benefits"],
  fresh: ["hero", "banner", "categories", "products", "testimonials", "benefits"],
  techline: ["hero", "categories", "products", "bestsellers", "faq", "benefits"],
};

// Product and landing pages ship with a full, professional structure.
const SURFACE_LAYOUTS = {
  product: ["buy", "benefits", "reviews", "order_form"],
  landing: ["offer_hero", "benefits", "media_text", "faq", "order_form"],
};

export function defaultDocument(surface, template) {
  const layout = surface === "home" ? TEMPLATE_LAYOUTS[template] || TEMPLATE_LAYOUTS.atelier : SURFACE_LAYOUTS[surface] || [];
  return { version: 1, sections: layout.map((type) => createSection(type)).filter(Boolean) };
}

const trim = (value, max) => String(value || "").trim().slice(0, max);

// A landing page that was written before the section editor keeps all of its
// content: the seeded document is built from the landing record itself.
const landingSectionBuilders = {
  offer_hero: (landing, design) =>
    createSection("offer_hero", {
      style: design.hero,
      eyebrow: "",
      title: trim(landing.headline, 90),
      subtitle: trim(landing.subheadline, 240),
      image: landing.images?.[0] || "",
      cta_label: trim(landing.cta_text, 24) || "اطلب الآن",
    }),
  benefits: (landing) => {
    const benefits = (landing.benefits || []).filter(Boolean).slice(0, 6);
    if (!benefits.length) return null;
    return createSection("benefits", {
      title: "لماذا هذا المنتج",
      items: benefits.map((benefit) => ({ title: trim(benefit, 40), text: "" })),
    });
  },
  media_text: (landing) => {
    if (!landing.description) return null;
    return createSection("media_text", {
      title: "تفاصيل المنتج",
      body: trim(landing.description, 700),
      image: landing.images?.[1] || landing.images?.[0] || "",
    });
  },
  text: (landing) => {
    const body = [landing.guarantee_text, landing.delivery_text].filter(Boolean).join("\n\n");
    if (!body) return null;
    return createSection("text", { title: "الضمان والتوصيل", body: trim(body, 900) });
  },
  banner: (landing) =>
    createSection("banner", {
      title: trim(landing.headline, 60) || "عرض خاص",
      subtitle: trim(landing.cta_text, 160),
      image: landing.images?.[2] || landing.images?.[0] || "",
      cta_label: trim(landing.cta_text, 24) || "اطلب الآن",
    }),
  faq: (landing) => {
    const faq = (landing.faq || []).filter((item) => item?.question && item?.answer).slice(0, 10);
    if (!faq.length) return null;
    return createSection("faq", {
      items: faq.map((item) => ({ question: trim(item.question, 120), answer: trim(item.answer, 400) })),
    });
  },
  order_form: () => createSection("order_form"),
};

// The landing page a merchant starts from: the chosen design's composition,
// filled with the page's own content. Every section stays editable afterwards.
export function landingDefaultDocument(landing, designValue) {
  if (!landing) return defaultDocument("landing").sections;
  const design = resolveLandingDesign(designValue);
  return design.flow
    .map((type) => landingSectionBuilders[type]?.(landing, design))
    .filter(Boolean);
}

// Saved data is untrusted: repair what we can, drop unknown sections, re-insert
// the page's core sections, and fall back to the default layout instead of
// breaking the page.
export function resolveDocument(saved, surface = "home", template = "dawn") {
  const allowed = new Set(definitionsFor(surface).map((definition) => definition.type));
  let sections = Array.isArray(saved?.sections)
    ? saved.sections
        .map(sanitizeSection)
        .filter((section) => section && allowed.has(section.type))
    : [];

  if (!sections.length) sections = defaultDocument(surface, template).sections;

  coreTypesFor(surface).forEach((type, index) => {
    if (!sections.some((section) => section.type === type)) {
      const section = createSection(type);
      if (section) sections.splice(index, 0, section);
    }
  });

  return sections.slice(0, MAX_SECTIONS_PER_PAGE);
}