import { LIFETIME_PRICE, LIFETIME_SEATS } from "@/lib/lifetime";

// The public plan catalogue — one source for the marketing pages, the pricing
// calculator and the checkout summary. Prices are monthly in DZD; paying for
// 3 / 6 / 12 months up front is discounted.
export const DURATIONS = [
  { months: 1, label: "شهري", short: "شهر", discount: 0 },
  { months: 3, label: "3 أشهر", short: "3 أشهر", discount: 10 },
  { months: 6, label: "6 أشهر", short: "6 أشهر", discount: 15 },
  { months: 12, label: "12 شهراً", short: "12 شهراً", discount: 20 },
];

export const durationByMonths = (months) =>
  DURATIONS.find((item) => item.months === Number(months)) || DURATIONS[0];

export const formatPrice = (value) => Math.round(Number(value) || 0).toLocaleString("en-US");

// Total for a duration, the effective monthly price and what the prepayment saves.
export function planQuote(monthlyPrice, months = 1) {
  const base = Math.max(0, Math.round(Number(monthlyPrice) || 0));
  const duration = durationByMonths(months);
  const gross = base * duration.months;
  const total = Math.round((gross * (100 - duration.discount)) / 100);
  return {
    months: duration.months,
    discount: duration.discount,
    label: duration.label,
    base_monthly: base,
    monthly: duration.months > 0 ? Math.round(total / duration.months) : base,
    total,
    gross,
    savings: gross - total,
  };
}

const UNLIMITED = 0;

export const PLAN_CATALOG = [
  {
    // عرض الإطلاق: دفعة واحدة، كل الميزات بلا حد، ولعدد محدود من المقاعد.
    slug: "lifetime",
    name: "مدى الحياة",
    tagline: "دفعة واحدة، كل شيء بلا حدود، إلى الأبد — لأول 200 بائع فقط",
    price_monthly: LIFETIME_PRICE,
    one_time: true,
    lifetime: true,
    seats: LIFETIME_SEATS,
    highlighted: true,
    spec: {
      orders: UNLIMITED,
      stores: UNLIMITED,
      team: UNLIMITED,
      landing_per_product: UNLIMITED,
      products: UNLIMITED,
      ai_credits: UNLIMITED,
      roles: true,
      inventory: "full",
      finance: "full",
      carriers: "all",
      returns: true,
      support: "priority",
      sla: true,
      integrations: true,
      account_manager: false,
    },
    bullets: [
      "طلبيات بلا حد — للأبد",
      "فريق بلا حد وكل الصلاحيات",
      "المخزون والمالية كاملة (محافظ، مصاريف، محاكي)",
      "متجر وصفحات هبوط وقوالب بلا حد",
      "نقطة بيع، باركود، وتكاملات وشركات توصيل",
      "تحديثات المنصة المستقبلية مجاناً",
    ],
  },
  {
    slug: "starter",
    name: "Starter",
    tagline: "لبداية منظمة: طلباتك ومخزونك في مكان واحد",
    price_monthly: 1900,
    highlighted: false,
    spec: {
      orders: 300,
      stores: 1,
      team: 1,
      landing_per_product: 3,
      products: 25,
      ai_credits: 0,
      roles: false,
      inventory: "basic",
      finance: "profit",
      carriers: "all",
      returns: true,
      support: "standard",
      sla: false,
      integrations: false,
      account_manager: false,
    },
    bullets: [
      "300 طلبية شهرياً",
      "متجر واحد",
      "مستخدم واحد",
      "3 صفحات هبوط لكل منتج",
      "مخزون 25 صنفاً",
      "كل شركات التوصيل مع التتبع",
      "الرتور والاستبدال",
      "أرباح لكل منتج",
    ],
  },
  {
    slug: "basic",
    name: "Basic",
    tagline: "للفريق الذي يكبر: صلاحيات وتوزيع طلبيات",
    price_monthly: 4900,
    highlighted: true,
    spec: {
      orders: 1500,
      stores: 3,
      team: 5,
      landing_per_product: 10,
      products: 300,
      ai_credits: 60,
      roles: true,
      inventory: "basic",
      finance: "profit",
      carriers: "all",
      returns: true,
      support: "standard",
      sla: false,
      integrations: false,
      account_manager: false,
    },
    bullets: [
      "1,500 طلبية شهرياً",
      "3 متاجر",
      "5 أعضاء فريق",
      "الأدوار والصلاحيات وتوزيع الطلبيات",
      "10 صفحات هبوط لكل منتج",
      "60 رصيد ذكاء اصطناعي",
    ],
  },
  {
    slug: "advanced",
    name: "Advanced",
    tagline: "بلا حدود: مخزون ومالية كاملة ودعم أولوية",
    price_monthly: 9900,
    highlighted: false,
    spec: {
      orders: UNLIMITED,
      stores: UNLIMITED,
      team: UNLIMITED,
      landing_per_product: UNLIMITED,
      products: UNLIMITED,
      ai_credits: 150,
      roles: true,
      inventory: "full",
      finance: "full",
      carriers: "all",
      returns: true,
      support: "priority",
      sla: false,
      integrations: false,
      account_manager: false,
    },
    bullets: [
      "طلبيات بلا حد",
      "متاجر بلا حد",
      "فريق بلا حد",
      "المخزون كامل",
      "المالية كاملة: محافظ، مصاريف، محاكي",
      "150 رصيد ذكاء اصطناعي",
      "دعم أولوية ومكالمة إعداد",
    ],
  },
  {
    slug: "custom",
    name: "مخصص",
    tagline: "للمؤسسات: SLA وتكاملات خاصة ومدير حساب",
    price_monthly: 29000,
    from_price: true,
    highlighted: false,
    custom: true,
    spec: {
      orders: UNLIMITED,
      stores: UNLIMITED,
      team: UNLIMITED,
      landing_per_product: UNLIMITED,
      products: UNLIMITED,
      ai_credits: UNLIMITED,
      roles: true,
      inventory: "full",
      finance: "full",
      carriers: "all",
      returns: true,
      support: "dedicated",
      sla: true,
      integrations: true,
      account_manager: true,
    },
    bullets: ["كل شيء بلا حد", "SLA مكتوب", "تكاملات خاصة", "مدير حساب مخصص"],
  },
];

export const planBySlug = (slug) => PLAN_CATALOG.find((plan) => plan.slug === slug) || null;

// الخطط الدورية وحدها تظهر في جداول المقارنة؛ عرض مدى الحياة له قسمه الخاص.
export const RECURRING_PLANS = PLAN_CATALOG.filter((plan) => !plan.one_time);
export const LIFETIME_PLAN = PLAN_CATALOG.find((plan) => plan.lifetime) || null;

const limitText = (value, unit) => (value === UNLIMITED ? "بلا حد" : `${formatPrice(value)} ${unit}`);

// Feature-by-feature comparison rows, generated from the same catalogue.
export const COMPARISON_GROUPS = [
  {
    title: "الطلبات والمتجر",
    rows: [
      { label: "الطلبيات شهرياً", value: (s) => limitText(s.orders, "طلبية") },
      { label: "عدد المتاجر", value: (s) => limitText(s.stores, "متجر") },
      { label: "أعضاء الفريق", value: (s) => limitText(s.team, "عضو") },
      { label: "صفحات هبوط لكل منتج", value: (s) => limitText(s.landing_per_product, "صفحة") },
      { label: "الأصناف في المخزون", value: (s) => limitText(s.products, "صنف") },
    ],
  },
  {
    title: "الفريق والعمليات",
    rows: [
      { label: "الأدوار والصلاحيات", value: (s) => (s.roles ? true : false) },
      { label: "توزيع الطلبيات على الفريق", value: (s) => (s.roles ? true : false) },
      { label: "كل شركات التوصيل مع التتبع", value: (s) => (s.carriers === "all" ? true : false) },
      { label: "الرتور والاستبدال", value: (s) => (s.returns ? true : false) },
      { label: "المخزون", value: (s) => (s.inventory === "full" ? "كامل" : "أساسي") },
      {
        label: "المالية",
        value: (s) => (s.finance === "full" ? "كاملة (محافظ، مصاريف، محاكي)" : "أرباح لكل منتج"),
      },
      {
        label: "الدعم",
        value: (s) =>
          s.support === "dedicated" ? "مدير حساب" : s.support === "priority" ? "أولوية + مكالمة إعداد" : "عادي",
      },
    ],
  },
];

// Honest, verifiable differences against the tools Algerian sellers compare us with.
export const COMPETITORS = [
  {
    name: "DzOrder",
    us: true,
    order_workflow: "تأكيد وتوصيل بمسارين منفصلين",
    driver_settlement: "تسوية لكل سائق ودفتر محفظة",
    inventory: "حركات وجرد وتنبيهات",
    finance: "ربح لكل منتج ومصاريف",
    storefront: "متجر وصفحات هبوط",
    price: "من 1,900 دج/شهر",
  },
  {
    name: "جداول Excel وواتساب",
    order_workflow: "يدوي ومعرّض للخطأ",
    driver_settlement: "غير متوفر",
    inventory: "يدوي",
    finance: "حسابات منفصلة",
    storefront: "لا يوجد",
    price: "وقتك فقط",
  },
  {
    name: "منصات المتاجر العامة",
    order_workflow: "أساسي، بلا مسار تأكيد",
    driver_settlement: "غير متوفر",
    inventory: "أساسي",
    finance: "تقارير بيع فقط",
    storefront: "متجر فقط",
    price: "بالدولار غالباً",
  },
  {
    name: "بناة متاجر محليون",
    order_workflow: "طلب واحد بلا مسارات",
    driver_settlement: "غير متوفر",
    inventory: "غير متوفر",
    finance: "غير متوفر",
    storefront: "متجر بسيط",
    price: "أرخص، بميزات أقل",
  },
];

// Phone shown to a seller whose store went over its monthly order quota: the
// order still arrives, the customer number stays hidden until the plan is upgraded.
export const maskPhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 6) return "•••• •• ••";
  return `${digits.slice(0, 2)} ••• •• ${digits.slice(-2)}`;
};