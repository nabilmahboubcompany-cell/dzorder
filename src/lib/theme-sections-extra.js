// مكتبة الأقسام الموسّعة (الجولة 1): محتوى، إثبات اجتماعي، وتجارة.
// كل قسم يعلن حقوله فقط؛ القيم تُعقَّم في theme-sections.js قبل الحفظ.

const heading = (title = "") => [
  { key: "title", label: "العنوان", kind: "text", max: 60, default: title },
  { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
];

const HREF_OPTIONS = [
  { value: "#products", label: "المنتجات" },
  { value: "#product-order", label: "نموذج الطلب" },
  { value: "/track", label: "تتبع الطلب" },
];

const cta = (label = "اطلب الآن") => [
  { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: label },
  { key: "cta_href", label: "وجهة الزر", kind: "select", default: "#product-order", options: HREF_OPTIONS },
];

const imageList = (label = "الصور", max = 8) => ({
  key: "images",
  label,
  kind: "items",
  max,
  itemFields: [{ key: "image", label: "الصورة", max: 700, image: true }],
  default: [],
});

export const EXTRA_DEFINITIONS = [
  {
    type: "logos",
    label: "شريط الشعارات",
    description: "شعارات شركاء أو علامات تبيعها، بلا ألوان صارخة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 50, default: "يثقون بنا" },
      {
        key: "items",
        label: "الشعارات",
        kind: "items",
        max: 8,
        itemFields: [
          { key: "text", label: "اسم الشعار", max: 30 },
          { key: "image", label: "الصورة", max: 700, image: true },
        ],
        default: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
      },
      { key: "grayscale", label: "تدرّج رمادي", kind: "toggle", default: true },
    ],
  },
  {
    type: "bento",
    label: "شبكة بينتو",
    description: "بطاقات غير متساوية تُبرز ميزة رئيسية وبجانبها تفاصيل.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("لماذا نحن"),
      {
        key: "items",
        label: "البطاقات",
        kind: "items",
        max: 6,
        itemFields: [
          { key: "title", label: "العنوان", max: 40 },
          { key: "text", label: "الوصف", max: 140 },
          { key: "image", label: "الصورة", max: 700, image: true },
        ],
        default: [
          { title: "توصيل سريع", text: "خلال 48 ساعة إلى معظم الولايات.", image: "" },
          { title: "دفع عند الاستلام", text: "", image: "" },
          { title: "ضمان الاستبدال", text: "", image: "" },
        ],
      },
    ],
  },
  {
    type: "compare",
    label: "جدول مقارنة",
    description: "قارن منتجك بالبدائل في صفوف قصيرة.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("لماذا هذا المنتج"),
      { key: "us_label", label: "عمودنا", kind: "text", max: 20, default: "منتجنا" },
      { key: "them_label", label: "العمود الآخر", kind: "text", max: 20, default: "البدائل" },
      {
        key: "items",
        label: "الصفوف",
        kind: "items",
        max: 8,
        itemFields: [
          { key: "feature", label: "المعيار", max: 50 },
          { key: "us", label: "عندنا", max: 30 },
          { key: "them", label: "عند غيرنا", max: 30 },
        ],
        default: [
          { feature: "الدفع عند الاستلام", us: "متوفر", them: "غير متوفر" },
          { feature: "مدة التوصيل", us: "48 ساعة", them: "أسبوع" },
        ],
      },
    ],
  },
  {
    type: "reviews_wall",
    label: "جدار الآراء",
    description: "شبكة كثيفة من تقييمات الزبائن الحقيقية.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("ماذا يقول زبائننا"),
      { key: "limit", label: "أقصى عدد", kind: "number", min: 3, max: 12, default: 9 },
    ],
  },
  {
    type: "stats",
    label: "شريط الإحصاءات",
    description: "أرقام سريعة: طلبات، زبائن، سنوات خبرة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      {
        key: "items",
        label: "الأرقام",
        kind: "items",
        max: 4,
        itemFields: [
          { key: "value", label: "الرقم", max: 12 },
          { key: "label", label: "الوصف", max: 30 },
        ],
        default: [
          { value: "+2000", label: "طلب مسلَّم" },
          { value: "58", label: "ولاية" },
          { value: "48س", label: "مدة التوصيل" },
          { value: "4.9", label: "تقييم الزبائن" },
        ],
      },
    ],
  },
  {
    type: "countdown",
    label: "عدّاد تنازلي",
    description: "عدّاد لعرض محدود المدة.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("ينتهي العرض قريباً"),
      { key: "ends_at", label: "تاريخ الانتهاء", kind: "date", default: "" },
      ...cta("استفد من العرض"),
    ],
  },
  {
    type: "video",
    label: "فيديو",
    description: "فيديو تعريفي بصورة غلاف.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("شاهد المنتج"),
      { key: "video_url", label: "رابط الفيديو", kind: "text", max: 500, default: "", hint: "رابط MP4 مباشر." },
      { key: "poster", label: "صورة الغلاف", kind: "image", default: "" },
    ],
  },
  {
    type: "gallery",
    label: "معرض صور",
    description: "شبكة صور بأحجام مختلفة (masonry).",
    surfaces: ["home", "product", "landing"],
    fields: [...heading("معرض الصور"), imageList("الصور", 10)],
  },
  {
    type: "marquee",
    label: "شريط متحرك",
    description: "شريط نصي متحرك للعروض السريعة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "text", label: "النص", kind: "text", max: 90, default: "توصيل لكل الولايات · الدفع عند الاستلام" },
      {
        key: "speed",
        label: "السرعة",
        kind: "select",
        default: "normal",
        options: [
          { value: "slow", label: "بطيء" },
          { value: "normal", label: "عادي" },
          { value: "fast", label: "سريع" },
        ],
      },
      { key: "tone", label: "خلفية ملونة", kind: "toggle", default: true },
    ],
  },
  {
    type: "sticky_buy",
    label: "شريط شراء لاصق",
    description: "شريط أسفل الشاشة يبقى مع الزبون أثناء التصفح.",
    surfaces: ["product", "landing"],
    fields: [
      { key: "label", label: "نص الزر", kind: "text", max: 24, default: "اطلب الآن" },
      { key: "note", label: "ملاحظة صغيرة", kind: "text", max: 40, default: "الدفع عند الاستلام" },
    ],
  },
  {
    type: "trust",
    label: "شارات الثقة",
    description: "أربع شارات قصيرة تحت الزر.",
    surfaces: ["home", "product", "landing"],
    fields: [
      {
        key: "items",
        label: "الشارات",
        kind: "items",
        max: 4,
        itemFields: [
          { key: "title", label: "العنوان", max: 24 },
          { key: "text", label: "الوصف", max: 50 },
        ],
        default: [
          { title: "دفع عند الاستلام", text: "ادفع بعد الفحص" },
          { title: "توصيل سريع", text: "48 ساعة" },
          { title: "استبدال مجاني", text: "خلال 7 أيام" },
          { title: "دعم واتساب", text: "نجيبك بسرعة" },
        ],
      },
    ],
  },
  {
    type: "shipping_calc",
    label: "حاسبة التوصيل",
    description: "تقدير سعر التوصيل من إعدادات متجرك.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("احسب التوصيل"),
      { key: "note", label: "ملاحظة", kind: "textarea", max: 140, default: "السعر تقديري ويُؤكَّد عند الاتصال." },
    ],
  },
  {
    type: "size_guide",
    label: "دليل المقاسات",
    description: "جدول مقاسات بسيط.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("دليل المقاسات"),
      {
        key: "items",
        label: "الصفوف",
        kind: "items",
        max: 8,
        itemFields: [
          { key: "size", label: "المقاس", max: 12 },
          { key: "chest", label: "الصدر", max: 12 },
          { key: "waist", label: "الخصر", max: 12 },
          { key: "hips", label: "الأرداف", max: 12 },
        ],
        default: [
          { size: "S", chest: "86-90", waist: "70-74", hips: "92-96" },
          { size: "M", chest: "91-95", waist: "75-79", hips: "97-101" },
          { size: "L", chest: "96-100", waist: "80-84", hips: "102-106" },
        ],
      },
    ],
  },
  {
    type: "bundles",
    label: "منتقي الباقات",
    description: "أسعار الكمية للمنتج كباقات قابلة للاختيار.",
    surfaces: ["product", "landing"],
    fields: [...heading("اشترِ أكثر، ادفع أقل")],
  },
  {
    type: "bundle_picker",
    label: "باقات قابلة للتسمية",
    description: "باقات باسم وسعر ووفر واضح، تُختار بنقرة وتضبط الكمية.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("اختر باقتك"),
      {
        key: "note",
        label: "ملاحظة تحت البطاقات",
        kind: "text",
        max: 90,
        default: "الأسعار تشمل كل قطع الباقة، وتُحسب تلقائياً في الطلب.",
      },
    ],
  },
  {
    type: "related",
    label: "منتجات ذات صلة",
    description: "منتجات من نفس القسم.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("قد يعجبك أيضاً"),
      { key: "limit", label: "أقصى عدد", kind: "number", min: 2, max: 8, default: 4 },
    ],
  },
  {
    type: "newsletter",
    label: "نشرة بريدية",
    description: "اجمع بريد الزبائن للعروض القادمة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("اشترك في النشرة"),
      { key: "placeholder", label: "نص الحقل", kind: "text", max: 30, default: "بريدك الإلكتروني" },
      { key: "cta_label", label: "نص الزر", kind: "text", max: 20, default: "اشترك" },
      { key: "note", label: "ملاحظة", kind: "text", max: 80, default: "لن نرسل إلا العروض المهمة." },
    ],
  },
  {
    type: "ugc",
    label: "شبكة صور الزبائن",
    description: "صور يشاركها الزبائن مع حسابك.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("صور من زبائننا"),
      { key: "handle", label: "اسم الحساب", kind: "text", max: 30, default: "" },
      imageList("الصور", 8),
    ],
  },
  {
    type: "before_after",
    label: "قبل وبعد",
    description: "صورتان متقابلتان تُظهران الفرق.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("الفرق قبل وبعد"),
      { key: "before", label: "صورة قبل", kind: "image", default: "" },
      { key: "after", label: "صورة بعد", kind: "image", default: "" },
      { key: "before_label", label: "تسمية قبل", kind: "text", max: 20, default: "قبل" },
      { key: "after_label", label: "تسمية بعد", kind: "text", max: 20, default: "بعد" },
    ],
  },
  {
    type: "features_icons",
    label: "مزايا بأيقونات",
    description: "أربع مزايا بأيقونات كبيرة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("ما يميّزنا"),
      {
        key: "items",
        label: "المزايا",
        kind: "items",
        max: 4,
        itemFields: [
          { key: "title", label: "العنوان", max: 30 },
          { key: "text", label: "الوصف", max: 90 },
        ],
        default: [
          { title: "جودة مضمونة", text: "منتجات مختارة بعناية." },
          { title: "توصيل سريع", text: "إلى بابك." },
          { title: "دعم فوري", text: "واتساب وهاتف." },
          { title: "أسعار عادلة", text: "بلا وسطاء." },
        ],
      },
    ],
  },
  {
    type: "tabs",
    label: "تبويبات",
    description: "محتوى منظّم في تبويبات.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("تفاصيل أكثر"),
      {
        key: "items",
        label: "التبويبات",
        kind: "items",
        max: 4,
        itemFields: [
          { key: "label", label: "اسم التبويب", max: 24 },
          { key: "body", label: "المحتوى", max: 400 },
        ],
        default: [
          { label: "الوصف", body: "" },
          { label: "التوصيل", body: "توصيل لكل الولايات مع الدفع عند الاستلام." },
        ],
      },
    ],
  },
  {
    type: "specs",
    label: "جدول مواصفات",
    description: "قائمة مواصفات تقنية.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("المواصفات"),
      {
        key: "items",
        label: "المواصفات",
        kind: "items",
        max: 12,
        itemFields: [
          { key: "label", label: "المواصفة", max: 40 },
          { key: "value", label: "القيمة", max: 60 },
        ],
        default: [
          { label: "المادة", value: "" },
          { label: "الوزن", value: "" },
        ],
      },
    ],
  },
  {
    type: "quantity_prices",
    label: "أسعار الكمية",
    description: "جدول يوضح سعر الوحدة عند شراء أكثر.",
    surfaces: ["product", "landing"],
    fields: [...heading("أسعار الكمية")],
  },
  {
    type: "urgency",
    label: "شريط إلحاح",
    description: "سطر قصير يدفع للطلب الآن.",
    surfaces: ["product", "landing"],
    fields: [
      { key: "text", label: "النص", kind: "text", max: 70, default: "الكمية محدودة — الطلب يُؤكَّد بالهاتف" },
      { key: "subtext", label: "سطر ثانٍ", kind: "text", max: 70, default: "" },
    ],
  },
  {
    type: "whatsapp_cta",
    label: "زر واتساب",
    description: "دعوة لمراسلة المتجر على واتساب.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("عندك سؤال؟"),
      { key: "cta_label", label: "نص الزر", kind: "text", max: 24, default: "راسلنا على واتساب" },
      { key: "note", label: "ملاحظة", kind: "text", max: 80, default: "نجيبك خلال دقائق." },
    ],
  },
  {
    type: "columns_text",
    label: "نص متعدد الأعمدة",
    description: "فقرات قصيرة في عمودين أو ثلاثة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("تفاصيل المتجر"),
      {
        key: "columns",
        label: "عدد الأعمدة",
        kind: "select",
        default: "3",
        options: [
          { value: "2", label: "عمودان" },
          { value: "3", label: "ثلاثة" },
        ],
      },
      {
        key: "items",
        label: "الأعمدة",
        kind: "items",
        max: 3,
        itemFields: [
          { key: "title", label: "العنوان", max: 30 },
          { key: "text", label: "النص", max: 240 },
        ],
        default: [
          { title: "من نحن", text: "" },
          { title: "التوصيل", text: "" },
          { title: "الاستبدال", text: "" },
        ],
      },
    ],
  },
  {
    type: "testimonial_carousel",
    label: "كاروسيل الآراء",
    description: "آراء تتحرك أفقياً.",
    surfaces: ["home", "product", "landing"],
    fields: [...heading("آراء سريعة"), { key: "limit", label: "أقصى عدد", kind: "number", min: 3, max: 10, default: 6 }],
  },
  {
    type: "cod_notice",
    label: "تنبيه الولايات والدفع",
    description: "يوضح أن الدفع عند الاستلام والتوصيل لكل الولايات.",
    surfaces: ["product", "landing"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 50, default: "الدفع عند الاستلام" },
      { key: "text", label: "النص", kind: "textarea", max: 180, default: "تدفع نقداً عند استلام طلبك، والتوصيل متوفر إلى كل الولايات." },
      { key: "show_wilaya", label: "إظهار ولاية المتجر", kind: "toggle", default: true },
    ],
  },
  {
    type: "image_text_alt",
    label: "صورة ونص متبادل",
    description: "صفوف تتناوب فيها الصورة يميناً ويساراً.",
    surfaces: ["product", "landing"],
    fields: [
      ...heading("تفاصيل المنتج"),
      {
        key: "items",
        label: "الصفوف",
        kind: "items",
        max: 3,
        itemFields: [
          { key: "title", label: "العنوان", max: 40 },
          { key: "text", label: "النص", max: 240 },
          { key: "image", label: "الصورة", max: 700, image: true },
        ],
        default: [{ title: "", text: "", image: "" }],
      },
    ],
  },
];