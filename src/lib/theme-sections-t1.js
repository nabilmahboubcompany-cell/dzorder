// أقسام الجولة T1: قصة، تابعنا، فاصل، تنبيه مشتريات حديثة.
// نفس عقد الأقسام: type/label/description/surfaces/fields فقط.

const heading = (title = "") => [
  { key: "title", label: "العنوان", kind: "text", max: 60, default: title },
  { key: "subtitle", label: "الوصف", kind: "textarea", max: 160, default: "" },
];

export const T1_DEFINITIONS = [
  {
    type: "story",
    label: "قصة المتجر",
    description: "خط زمني أو خطوات قصة العلامة: كيف بدأت وكيف تعمل.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("قصتنا"),
      {
        key: "items",
        label: "محطات القصة",
        kind: "items",
        max: 6,
        itemFields: [
          { key: "title", label: "العنوان", max: 40 },
          { key: "text", label: "النص", max: 140 },
          { key: "image", label: "الصورة", max: 700, image: true },
        ],
        default: [
          { title: "البداية", text: "بدأنا بفكرة بسيطة: منتج يستحق أن يصل إلى بابك.", image: "" },
          { title: "اليوم", text: "نخدم مئات الزبائن في كل الولايات، بنفس العناية.", image: "" },
        ],
      },
    ],
  },
  {
    type: "social_follow",
    label: "تابعنا",
    description: "روابط حساباتك الاجتماعية بأسطر قصيرة وأزرار واضحة.",
    surfaces: ["home", "product", "landing"],
    fields: [
      ...heading("تابعنا"),
      { key: "show_facebook", label: "فيسبوك", kind: "toggle", default: true },
      { key: "show_instagram", label: "إنستغرام", kind: "toggle", default: true },
      { key: "show_whatsapp", label: "واتساب", kind: "toggle", default: true },
      { key: "note", label: "سطر إضافي", kind: "text", max: 80, default: "عروض جديدة كل أسبوع" },
    ],
  },
  {
    type: "divider",
    label: "فاصل",
    description: "مساحة أو خط رفيع يفصل بين مجموعتين من الأقسام.",
    surfaces: ["home", "product", "landing"],
    fields: [
      {
        key: "kind",
        label: "الشكل",
        kind: "select",
        default: "line",
        options: [
          { value: "line", label: "خط رفيع" },
          { value: "space", label: "مساحة فقط" },
          { value: "dots", label: "ثلاث نقاط" },
        ],
      },
      { key: "title", label: "نص وسطي", kind: "text", max: 50, default: "" },
    ],
  },
  {
    type: "recent_sales",
    label: "مشتريات حديثة",
    description: "تنبيه اجتماعي يذكّر الزائر بأن المتجر يستقبل طلبات فعلاً.",
    surfaces: ["home", "product", "landing"],
    fields: [
      { key: "title", label: "العنوان", kind: "text", max: 50, default: "طلبات وصلت هذا الأسبوع" },
      { key: "note", label: "النص", kind: "textarea", max: 120, default: "زبائن من مختلف الولايات يطلبون من المتجر." },
      { key: "limit", label: "عدد المنتجات", kind: "number", min: 2, max: 6, default: 3 },
    ],
  },
];