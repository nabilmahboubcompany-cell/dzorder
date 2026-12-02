// عرض الإطلاق: اشتراك مدى الحياة لعدد محدود من المقاعد. القيم مشتركة بين
// واجهات التسويق والخادم حتى يبقى الرقم والسعر واحداً في كل مكان.
export const LIFETIME_SEATS = 200;
export const LIFETIME_PRICE = 3900;

export const isLifetimePlan = (plan) =>
  !!plan && (plan.billing_type === "lifetime" || plan.slug === "lifetime");

export const lifetimeSeatsLimit = (plan) =>
  Math.max(1, Number(plan?.seats_limit) || LIFETIME_SEATS);

// حالة العرض كما تُعرض للزائر: المقاعد المحجوزة والمتبقية.
export const lifetimeOfferState = ({ plan, taken } = {}) => {
  const total = lifetimeSeatsLimit(plan);
  const used = Math.max(0, Math.min(total, Number(taken) || 0));
  const left = Math.max(0, total - used);
  return {
    total,
    taken: used,
    left,
    percent: Math.round((used / total) * 100),
    open: !!plan && plan.is_active !== false && left > 0,
  };
};