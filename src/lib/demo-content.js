// المحتوى التجريبي لكل قالب: منتجات وصفحة هبوط وصفحة شكر جاهزة، تُنسخ كبيانات
// حقيقية داخل متجر التاجر (بوسم demo) فيقدر يعدّلها أو يحذفها وقتما يريد.
export const DEMO_TAG = "demo";

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

const P = {
  shirt: IMG("photo-1441986300917-64674bd600d8"),
  coat: IMG("photo-1490481651871-ab68de25d43d"),
  bag: IMG("photo-1483985988355-763728e1935b"),
  perfume: IMG("photo-1541643600914-78b084683601"),
  watch: IMG("photo-1523275335684-37898b6baf30"),
  headphones: IMG("photo-1505740420928-5e560c06d30e"),
  phone: IMG("photo-1511707171634-5f897ff02aa9"),
  cosmetics: IMG("photo-1596462502278-27bfdc403348"),
  skincare: IMG("photo-1556228720-195a672e8a03"),
  grocery: IMG("photo-1542838132-92c53300491e"),
  craft: IMG("photo-1452860606245-08befc0ff44b"),
  kids: IMG("photo-1517705008128-361805f42e86"),
  sport: IMG("photo-1517836357463-d25dfeac3438"),
  sofa: IMG("photo-1555041469-a586c61ea9bc"),
  parcel: IMG("photo-1586528116311-ad8dd3c8310d"),
  boxes: IMG("photo-1566576912321-d58ddd7a6088"),
  store: IMG("photo-1441984904996-e0b6ba687e04"),
};

const product = (name, price, compare_at_price, short_description, images, features, featured = false) => ({
  name,
  price,
  compare_at_price,
  short_description,
  description: `${short_description}\n\nمنتج تجريبي جاهز للتعديل: بدّل الاسم والسعر والصور بمنتجك الحقيقي، أو احذف المحتوى التجريبي كاملاً من لوحة المتجر وابدأ بمنتجاتك.`,
  images,
  features,
  is_featured: featured,
});

const CATALOG = {
  fashion: {
    design: "story",
    products: [
      product("قميص كتان بقصة واسعة", 4900, 6900, "قميص صيفي خفيف بقماش كتان طبيعي، مريح لكل النهار.", [P.shirt, P.coat], ["كتان 100%", "مقاسات من S إلى XL", "توصيل لكل الولايات"], true),
      product("حقيبة يد جلدية", 8900, 0, "حقيبة عملية بجلد ناعم ومساحة داخلية منظمة.", [P.bag, P.shirt], ["جلد صناعي فاخر", "حزام كتف قابل للفك"]),
      product("معطف خفيف بجيوب", 11900, 14900, "معطف بخطوط بسيطة يناسب الخريف والمساء.", [P.coat, P.bag], ["قماش مقاوم للرياح", "جيوب أمامية"]),
    ],
  },
  luxe: {
    design: "spotlight",
    products: [
      product("عطر عود ملكي 50 مل", 12000, 15000, "عطر شرقي بثبات طويل، مثالي للمناسبات.", [P.perfume, P.watch], ["ثبات من 8 إلى 12 ساعة", "علبة هدية أصلية"], true),
      product("ساعة كلاسيكية بسوار جلد", 18900, 0, "ساعة هادئة بمينا نظيف وسوار جلد طبيعي.", [P.watch, P.perfume], ["حركة كوارتز يابانية", "مقاومة للماء 3 ATM"]),
      product("صندوق هدايا فاخر", 3500, 0, "تغليف أنيق مع بطاقة إهداء مكتوبة يدوياً.", [P.perfume, P.store], ["بطاقة إهداء مجانية", "شريط ساتان"]),
    ],
  },
  tech: {
    design: "minimal",
    products: [
      product("سماعات لاسلكية عازلة للضوضاء", 7900, 9900, "صوت نقي وعزل فعّال، مع بطارية تدوم اليوم كاملاً.", [P.headphones, P.phone], ["بلوتوث 5.3", "بطارية 30 ساعة", "ضمان 6 أشهر"], true),
      product("شاحن سريع 65W", 3900, 0, "شاحن صغير يكفي الهاتف والحاسوب معاً.", [P.phone, P.headphones], ["منفذ USB-C مزدوج", "حماية من الحرارة"]),
      product("ساعة ذكية رياضية", 11900, 13900, "تتابع نشاطك ونومك وتستقبل الإشعارات.", [P.watch, P.phone], ["مقاومة للماء", "قياس النبض والأكسجين"]),
    ],
  },
  beauty: {
    design: "proof",
    products: [
      product("سيروم فيتامين C", 3400, 4200, "يوحّد لون البشرة ويعطيها إشراقة طبيعية.", [P.cosmetics, P.skincare], ["تركيز 15%", "مناسب للاستعمال اليومي"], true),
      product("كريم مرطب ليلي", 2900, 0, "ترطيب عميق بخلاصة الصبار وزبدة الشيا.", [P.skincare, P.cosmetics], ["بلا عطور صناعية", "لكل أنواع البشرة"]),
      product("مجموعة عناية كاملة", 7500, 9900, "ثلاث خطوات بسيطة صباحاً ومساءً.", [P.cosmetics, P.store], ["سيروم + مرطب + واقي"]),
    ],
  },
  food: {
    design: "classic",
    products: [
      product("زيت زيتون بكر ممتاز 1 لتر", 1800, 0, "معصور على البارد من زيتون الشمال.", [P.grocery, P.craft], ["عصرة أولى", "قارورة زجاج معتمة"], true),
      product("عسل جبلي طبيعي 500غ", 2600, 3200, "عسل خام غير مبستر بمرارة خفيفة.", [P.craft, P.grocery], ["مناحل محلية", "بلا سكر مضاف"]),
      product("صابون طبيعي بزيت الزيتون", 900, 0, "صابون يدوي بزيت الزيتون والغار.", [P.craft, P.grocery], ["صناعة يدوية", "بلا مواد كيميائية"]),
    ],
  },
  kids: {
    design: "story",
    products: [
      product("لعبة تركيب خشبية", 3200, 3900, "تنمّي التركيز والمهارة الحركية عند الأطفال.", [P.kids, P.craft], ["خشب طبيعي مصقول", "من 3 سنوات فما فوق"], true),
      product("حقيبة مدرسية مريحة", 2800, 0, "خفيفة بظهر مبطن وحزام قابل للتعديل.", [P.kids, P.store], ["مقاومة للماء", "جيب للحاسوب"]),
      product("طقم هدايا أطفال", 4500, 0, "لعبة + دفتر تلوين + أقلام آمنة.", [P.kids, P.craft], ["تغليف هدية جاهز"]),
    ],
  },
  sports: {
    design: "direct",
    products: [
      product("حزام مقاومة احترافي", 2400, 0, "ثلاث مستويات مقاومة لتمارين البيت.", [P.sport, P.store], ["3 مستويات", "حقيبة حمل"], true),
      product("مكمل بروتين 1 كغ", 6800, 8500, "بروتين مصل اللبن بنكهة الفانيلا.", [P.sport, P.craft], ["24غ بروتين للحصة", "بلا سكر مضاف"]),
      product("زجاجة رياضية 750 مل", 1500, 0, "زجاجة معزولة تحفظ البرودة لساعات.", [P.sport, P.store], ["ستانلس ستيل", "بلا تسريب"]),
    ],
  },
  home: {
    design: "spotlight",
    products: [
      product("طاولة جانبية خشب", 12900, 0, "طاولة صغيرة بلمسة طبيعية لغرفة الجلوس.", [P.sofa, P.store], ["خشب صلب", "تجميع سهل"], true),
      product("وسادة ديكور كتان", 1900, 0, "غطاء قابل للغسل بلون محايد يناسب كل الأثاث.", [P.sofa, P.craft], ["قطن وكتان", "سحاب مخفي"]),
      product("سجادة صغيرة منسوجة", 8900, 11500, "سجادة ناعمة بمقاس مناسب للمدخل.", [P.store, P.sofa], ["نسيج مقاوم للانزلاق"]),
    ],
  },
  general: {
    design: "classic",
    products: [
      product("المنتج الأكثر مبيعاً", 4900, 6500, "منتج عملي يجمع بين الجودة والسعر المناسب.", [P.store, P.parcel], ["جودة مضمونة", "توصيل لكل الولايات"], true),
      product("طقم ثلاث قطع", 8900, 11000, "حزمة موفّرة من ثلاث قطع أساسية.", [P.boxes, P.store], ["توفير 20%", "تغليف محمي"]),
      product("عرض البداية", 2900, 0, "قطعة واحدة بسعر تجريبي للتجربة.", [P.parcel, P.boxes], ["سعر تجريبي", "دفع عند الاستلام"]),
    ],
  },
};

const GROUP_BY_TEMPLATE = {
  atelier: "fashion",
  runway: "fashion",
  meridian: "fashion",
  aura: "luxe",
  nova: "tech",
  techline: "tech",
  bloom: "beauty",
  souq: "food",
  fresh: "food",
  craft: "food",
  pop: "kids",
  pulse: "sports",
  maison: "home",
  mono: "general",
  impact: "general",
  express: "general",
  horizon: "general",
};

export const demoCatalog = (template) => CATALOG[GROUP_BY_TEMPLATE[template] || "general"];

// صفحة الهبوط التجريبية: تُبنى من المنتج التجريبي الأول حتى تكون متسقة معه.
export function demoLanding(storeName, catalog) {
  const first = catalog.products[0];
  return {
    title: first.name,
    headline: first.name,
    subheadline: first.short_description,
    description: `${first.description}\n\nالدفع عند الاستلام في كل الولايات، مع إمكانية المعاينة قبل الدفع.`,
    images: first.images,
    benefits: first.features,
    faq: [
      { question: "كيف أدفع؟", answer: "الدفع عند الاستلام بعد استلام الطلب ومعاينته." },
      { question: "كم يستغرق التوصيل؟", answer: "من 2 إلى 5 أيام عمل حسب الولاية." },
      { question: "هل يمكنني تغيير الطلب؟", answer: "نعم، اتصل بنا قبل الإرسال ونعدّل الطلب." },
    ],
    cta_text: "اطلب الآن",
    guarantee_text: "ضمان استبدال خلال 7 أيام إن وصلك المنتج مخالفاً للوصف.",
    delivery_text: "توصيل سريع لكل الولايات، والدفع عند الاستلام.",
    seo_title: `${first.name} — ${storeName}`,
    seo_description: first.short_description,
    design: catalog.design,
  };
}

export const demoThankYou = (storeName) => ({
  is_enabled: true,
  badge_text: "تم تسجيل الطلب",
  title: "شكراً لك، طلبك وصلنا",
  message: `فريق ${storeName} سيتصل بك لتأكيد الطلب قبل الإرسال. الدفع عند الاستلام.`,
  next_step_text: "سنتصل بك خلال ساعات العمل لتأكيد العنوان، ثم نرسل الطلب مع شركة التوصيل.",
  cta_label: "متابعة التسوق",
  cta_url: "/shop",
  show_order_number: true,
  show_summary: true,
});