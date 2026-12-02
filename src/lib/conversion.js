// منطق التحويل المشترك: أنواع خطوات المسار، تسعير العروض، واختيار العرض المناسب.
export const FUNNEL_STEP_TYPES = [
  { value: "landing", label: "صفحة هبوط", hint: "محتوى تعريفي يحرّك الزائر للخطوة التالية" },
  { value: "product", label: "صفحة منتج", hint: "منتج محدد مع أقسام صفحته" },
  { value: "checkout", label: "إتمام الطلب", hint: "فورم الدفع عند الاستلام مع العرض الإضافي" },
  { value: "upsell", label: "عرض بعد الطلب", hint: "إضافة منتج بنقرة واحدة بعد إرسال الطلب" },
  { value: "thankyou", label: "شكراً", hint: "ملخص الطلب ورقم التتبع" },
];

export const stepTypeLabel = (type) =>
  FUNNEL_STEP_TYPES.find((item) => item.value === type)?.label || "خطوة";

export const makeStepId = () => `st_${Math.random().toString(36).slice(2, 9)}`;

// سعر العرض: السعر المحدد إن وُجد، ثم نسبة الخصم على سعر المنتج.
export const offerPrice = (basePrice, priceOverride, discountPercent) => {
  const base = Math.max(0, Math.round(Number(basePrice) || 0));
  const override = Math.max(0, Math.round(Number(priceOverride) || 0));
  if (override > 0) return override;
  const percent = Math.min(90, Math.max(0, Math.round(Number(discountPercent) || 0)));
  if (!percent) return base;
  return Math.max(0, Math.round(base * (1 - percent / 100)));
};

export const funnelSteps = (steps) => (Array.isArray(steps) ? steps : []).filter((step) => step && step.id);

export const stepById = (steps, id) => funnelSteps(steps).find((step) => step.id === id) || null;

// الخطوة التالية حسب نوع الانتقال: عادي، بعد القبول، أو بعد الرفض.
export const nextStepId = (step, steps, transition = "next") => {
  if (!step) return "";
  const key = transition === "accept" ? "on_accept" : transition === "reject" ? "on_reject" : "next";
  const target = step[key];
  if (target && stepById(steps, target)) return target;
  const list = funnelSteps(steps);
  const index = list.findIndex((item) => item.id === step.id);
  return list[index + 1]?.id || "";
};

// العرض الإضافي الأنسب: الأخص أولاً (منتج/صفحة)، ثم العام.
export const matchBump = (offers, { productId = "", landingId = "" } = {}) => {
  const active = (Array.isArray(offers) ? offers : []).filter((offer) => offer?.is_active !== false);
  const scoped =
    active.find((offer) => offer.applies_to === "product" && offer.target_id && offer.target_id === productId) ||
    active.find((offer) => offer.applies_to === "landing" && offer.target_id && offer.target_id === landingId);
  return scoped || active.find((offer) => offer.applies_to === "all" || !offer.applies_to) || null;
};