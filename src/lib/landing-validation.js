// تحقق ما قبل النشر لصفحات الهبوط.
// الرسائل في قاموس واحد مستقل عن المنطق حتى تُترجم دون لمس الشروط.
export const LANDING_VALIDATION_MESSAGES = {
  name_missing: {
    ar: "أضف عنواناً واضحاً للصفحة قبل النشر (العنوان الرئيسي أو عنوان الصفحة).",
    en: "Add a clear page title before publishing (headline or page title).",
    fr: "Ajoutez un titre clair avant de publier (titre principal ou titre de la page).",
  },
  description_missing: {
    ar: "أضف وصفاً أو ميزة واحدة على الأقل قبل النشر، حتى لا تُنشر صفحة بلا محتوى.",
    en: "Add a description or at least one benefit before publishing, so the page is not empty.",
    fr: "Ajoutez une description ou au moins un avantage avant de publier.",
  },
  demo_text: {
    ar: "النص يحتوي عبارات تجريبية واضحة (مثل «نص تجريبي» أو «lorem ipsum»). استبدلها بنصك الحقيقي قبل النشر.",
    en: "The text contains obvious placeholder content (such as “sample text” or “lorem ipsum”). Replace it with real copy before publishing.",
    fr: "Le texte contient des placeholders évidents (« lorem ipsum », « texte d’exemple »). Remplacez-les avant de publier.",
  },
};

const DEMO_PATTERNS = [
  /lorem\s+ipsum/i,
  /لوريم\s*إيبسوم/,
  /نص\s+تجريبي/,
  /منتج\s+تجريبي/,
  /عنوان\s+الصفحة/,
  /اكتب\s+(هنا|وصف)/,
  /sample\s+(text|product)/i,
  /example\s+(text|product)/i,
  /test\s+product/i,
  /dummy\s+text/i,
];

export function landingValidationMessage(code, locale = "ar") {
  const row = LANDING_VALIDATION_MESSAGES[code];
  if (!row) return "";
  return row[locale] || row.ar;
}

/** يعيد كود الخطأ أو نصاً فارغاً عندما تكون الصفحة جاهزة للنشر. */
export function validateLandingForPublish(landing, product) {
  const title = String(landing?.headline || landing?.title || "").trim();
  if (!title) return "name_missing";

  const description = String(landing?.description || "").trim();
  const benefits = (Array.isArray(landing?.benefits) ? landing.benefits : []).filter(Boolean).join(" ").trim();
  const blocks = Array.isArray(landing?.blocks) ? landing.blocks : [];
  if (!description && !benefits && blocks.length === 0) return "description_missing";

  const haystack = [
    title,
    landing?.subheadline,
    description,
    benefits,
    landing?.cta_text,
    product?.name,
    product?.short_description,
  ]
    .filter(Boolean)
    .join(" \n ");

  if (DEMO_PATTERNS.some((pattern) => pattern.test(haystack))) return "demo_text";
  return "";
}