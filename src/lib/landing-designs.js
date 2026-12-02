// Landing page designs. A design is a composition: which storefront sections
// the page starts with, in which order, plus the tone of its hero. It only
// supplies defaults — every section stays editable in the page studio, and the
// merchant can switch design at any time without losing their content.
export const LANDING_DESIGNS = [
  {
    value: "classic",
    label: "كلاسيك",
    tagline: "الأكثر استعمالاً",
    description: "واجهة داكنة، مزايا سريعة، تفاصيل المنتج، ثم أسئلة شائعة قبل نموذج الطلب.",
    hero: "dark",
    flow: ["offer_hero", "benefits", "media_text", "faq", "order_form"],
  },
  {
    value: "story",
    label: "حكاية",
    tagline: "للمنتجات التي تحتاج شرحاً",
    description: "تبدأ بالتفاصيل والصور الكبيرة قبل المزايا، لتشرح المنتج خطوة بخطوة.",
    hero: "light",
    flow: ["offer_hero", "media_text", "benefits", "faq", "order_form"],
  },
  {
    value: "minimal",
    label: "مينيمال",
    tagline: "أقصر طريق للطلب",
    description: "واجهة فاتحة هادئة، مزايا مختصرة، ثم نموذج الطلب مباشرة بلا إطالة.",
    hero: "light",
    flow: ["offer_hero", "benefits", "order_form"],
  },
  {
    value: "proof",
    label: "إثبات",
    tagline: "لبناء الثقة",
    description: "مزايا، تفاصيل، فقرة ضمان وتوصيل، ثم أسئلة شائعة ترفع نسبة التأكيد.",
    hero: "light",
    flow: ["offer_hero", "benefits", "media_text", "text", "faq", "order_form"],
  },
  {
    value: "spotlight",
    label: "سبوتلايت",
    tagline: "للعروض والتخفيضات",
    description: "واجهة داكنة يليها بانر عرض بصور كبيرة، ثم المزايا والأسئلة والنموذج.",
    hero: "dark",
    flow: ["offer_hero", "banner", "benefits", "media_text", "faq", "order_form"],
  },
  {
    value: "direct",
    label: "مباشر",
    tagline: "لإعلانات الدفع عند الاستلام",
    description: "واجهة العرض ونموذج الطلب فقط — أقصى تركيز وأقل تشتيت للزائر.",
    hero: "dark",
    flow: ["offer_hero", "order_form"],
  },
];

export const LANDING_DESIGN_VALUES = LANDING_DESIGNS.map((design) => design.value);

export const resolveLandingDesign = (value) =>
  LANDING_DESIGNS.find((design) => design.value === value) || LANDING_DESIGNS[0];