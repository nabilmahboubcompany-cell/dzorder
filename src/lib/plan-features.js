// The feature catalogue every plan is built from. Stored on a plan as keys;
// unknown values (legacy free text) are still displayed as they are.
export const PLAN_FEATURES = [
  { key: "orders", label: "إدارة الطلبات", hint: "إنشاء ومتابعة الطلبات بكل الحالات" },
  { key: "confirmation", label: "تأكيد الطلبات بالهاتف", hint: "قائمة تأكيد لتقليل الرفض" },
  { key: "products", label: "المنتجات والخيارات", hint: "صور، مقاسات، ألوان وأسعار" },
  { key: "inventory", label: "المخزون والحركات", hint: "خصم تلقائي وتنبيهات النقص" },
  { key: "customers", label: "ملفات الزبائن", hint: "سجل الطلبات والمشتريات" },
  { key: "delivery", label: "التوصيل والأسعار", hint: "شركات وأسعار لكل ولاية" },
  { key: "finance", label: "المالية والدفاتر", hint: "إيرادات، مصاريف وربح صافي" },
  { key: "stats", label: "الإحصائيات والتقارير", hint: "أفضل المنتجات والولايات" },
  { key: "storefront", label: "متجر إلكتروني", hint: "رابط متجر يستقبل الطلبات" },
  { key: "themes", label: "قوالب وتخصيص المتجر", hint: "ثيمات وألوان وخطوط" },
  { key: "landing", label: "صفحات هبوط للمنتجات", hint: "صفحة بيع بفورم طلب" },
  { key: "coupons", label: "كوبونات الخصم", hint: "نسبة أو مبلغ بحدود" },
  { key: "reviews", label: "تقييمات الزبائن", hint: "نجوم وصور وملاحظات صوتية" },
  { key: "abandoned", label: "السلات المتروكة", hint: "استرجاع برسالة واتساب" },
  { key: "pixels", label: "بكسل وتتبع", hint: "Meta Pixel وTikTok Pixel" },
  { key: "webhooks", label: "Webhook للطلبات", hint: "ربط أنظمتك الخارجية" },
  { key: "imports", label: "استيراد البيانات", hint: "رفع المنتجات والزبائن من CSV" },
  { key: "team", label: "الفريق والأقسام والصلاحيات", hint: "فرق تأكيد ومتابعة ومخزون وصلاحيات مخصصة" },
  { key: "notifications", label: "تنبيهات ذكية", hint: "طلبات، مخزون واشتراك" },
  { key: "support", label: "الدعم والتذاكر", hint: "مراسلة الإدارة ومتابعة الردود" },
];

// Numeric limits. `top` limits live on the plan itself (they are enforced by
// the order/product rules), the rest live in plan.limits. `feature` ties a limit
// to the capability it belongs to, so a plan that doesn't include the feature
// shows the limit as unavailable instead of a number.
export const PLAN_LIMITS = [
  { key: "max_orders_per_month", label: "الطلبات شهرياً", unit: "طلب", storage: "top", feature: "orders" },
  { key: "max_products", label: "المنتجات", unit: "منتج", storage: "top", feature: "products" },
  { key: "max_landing_pages", label: "صفحات الهبوط", unit: "صفحة", storage: "limits", feature: "landing" },
  { key: "max_coupons", label: "الكوبونات", unit: "كوبون", storage: "limits", feature: "coupons" },
  { key: "max_team_members", label: "أعضاء الفريق", unit: "عضو", storage: "limits", feature: "team" },
  { key: "max_stores", label: "المتاجر", unit: "متجر", storage: "limits", feature: "storefront" },
];

export const featureLabel = (key) => PLAN_FEATURES.find((item) => item.key === key)?.label || key;

export const planLimitValue = (plan, key) => {
  const def = PLAN_LIMITS.find((item) => item.key === key);
  const raw = def?.storage === "limits" ? plan?.limits?.[key] : plan?.[key];
  return Number(raw) || 0;
};

export const planHasFeature = (plan, featureKey) => (plan?.features || []).includes(featureKey);

export const planIncluded = (plan) => PLAN_FEATURES.filter((item) => planHasFeature(plan, item.key));

export const planExcluded = (plan) => PLAN_FEATURES.filter((item) => !planHasFeature(plan, item.key));

// "بلا حد" only when the plan actually includes the capability; otherwise "—".
export const planLimitText = (plan, key) => {
  const def = PLAN_LIMITS.find((item) => item.key === key);
  if (def?.feature && !planHasFeature(plan, def.feature)) return "—";
  const value = planLimitValue(plan, key);
  return value > 0 ? value.toLocaleString("fr-DZ") : "بلا حد";
};