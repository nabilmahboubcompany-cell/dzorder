// The internal marketplace catalogue. Pure data so both the page and the
// server sync code read the same definition.
export const APP_CATALOG = [
  {
    key: "shopify",
    name: "Shopify",
    tagline: "اسحب منتجاتك من متجر Shopify",
    description:
      "يقرأ كتالوج المنتجات من رابط المتجر العام (products.json) أو من رابط API خاص، ويحدّث السعر والمخزون عند كل مزامنة.",
    reads: ["أسماء المنتجات", "الأسعار", "رموز SKU", "الكميات في المخزون", "الوصف المختصر"],
    writes: ["إنشاء منتجات جديدة في DzOrder", "تحديث السعر والمخزون للمنتجات المطابقة"],
    fields: [
      { key: "api_url", label: "رابط الكتالوج", placeholder: "https://your-shop.myshopify.com/products.json" },
      { key: "api_key", label: "رمز الوصول (اختياري)", secret: true },
    ],
  },
  {
    key: "woocommerce",
    name: "WooCommerce",
    tagline: "مزامنة منتجات WooCommerce",
    description:
      "يقرأ المنتجات من WooCommerce REST API باستخدام مفتاح المستهلك، ويطابقها مع منتجات DzOrder بالاسم أو SKU.",
    reads: ["أسماء المنتجات", "الأسعار", "الكميات", "SKU", "الوصف"],
    writes: ["إنشاء منتجات جديدة", "تحديث السعر والمخزون للمنتجات المطابقة"],
    fields: [
      { key: "api_url", label: "رابط المتجر", placeholder: "https://your-store.com" },
      { key: "api_key", label: "Consumer Key", secret: true },
      { key: "api_secret", label: "Consumer Secret", secret: true },
    ],
  },
  {
    key: "youcan",
    name: "YouCan",
    tagline: "جلب منتجات YouCan",
    description: "يقرأ المنتجات من YouCan عبر رمز وصول المتجر، ويستخدم نفس منطق المطابقة والتحديث.",
    reads: ["أسماء المنتجات", "الأسعار", "الكميات", "SKU"],
    writes: ["إنشاء منتجات جديدة", "تحديث السعر والمخزون للمنتجات المطابقة"],
    fields: [
      { key: "api_url", label: "رابط API (اختياري)", placeholder: "https://api.youcan.shop/products" },
      { key: "api_key", label: "Access Token", secret: true },
    ],
  },
  {
    key: "google_sheets",
    name: "Google Sheets",
    tagline: "جدول أسعار ومخزون مشترك",
    description:
      "مزامنة ثنائية الاتجاه مع جدول Google: قراءة عبر رابط النشر، وكتابة عبر رابط Apps Script الذي تنشئه أنت.",
    reads: ["الصفوف المنشورة من الجدول", "أعمدة الاسم والسعر والمخزون"],
    writes: ["تحديث صفوف الجدول عبر Apps Script", "إنشاء/تحديث منتجات DzOrder"],
    fields: [
      { key: "api_url", label: "رابط الجدول المنشور", placeholder: "https://docs.google.com/spreadsheets/d/…" },
    ],
  },
];

export const appMeta = (key) => APP_CATALOG.find((app) => app.key === key) || null;

export const APP_STATUS = {
  enabled: { label: "مفعّل", className: "chip-success" },
  disabled: { label: "معطّل", className: "chip-neutral" },
};