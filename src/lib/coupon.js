export const normalizeCouponCode = (code) =>
  String(code || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .slice(0, 24);

const round = (value) => Math.round(Number(value) || 0);

export const computeCouponDiscount = (coupon, subtotal) => {
  const base = Math.max(0, round(subtotal));
  const value = Number(coupon?.value) || 0;
  const raw = coupon?.type === "percent" ? Math.round((base * value) / 100) : Math.round(value);
  return Math.min(base, Math.max(0, raw));
};

export const couponHasScope = (coupon) =>
  (Array.isArray(coupon?.product_ids) && coupon.product_ids.length > 0) ||
  (Array.isArray(coupon?.category_ids) && coupon.category_ids.length > 0);

// مجموع السلة المؤهل للكوبون: منتجات وتصنيفات محددة فقط عند وجود تقييد.
export const eligibleCouponSubtotal = (coupon, items) => {
  if (!couponHasScope(coupon)) return null;
  const products = new Set((coupon.product_ids || []).filter(Boolean));
  const categories = new Set((coupon.category_ids || []).filter(Boolean));
  return (Array.isArray(items) ? items : []).reduce((sum, item) => {
    const match = products.has(item.product_id) || (item.category_id && categories.has(item.category_id));
    return match ? sum + round(item.line_total ?? Number(item.price) * Number(item.quantity)) : sum;
  }, 0);
};

const dayEnd = (date) => new Date(`${date}T23:59:59`).getTime();
const dayStart = (date) => new Date(`${date}T00:00:00`).getTime();

/**
 * تحقّق كامل من الكوبون: الصلاحية، حدود الاستعمال، أول طلب، وتقييد المنتجات.
 * ctx: { items, customer_orders, customer_uses, now }
 */
export function checkCoupon(coupon, subtotal, ctx = {}) {
  const now = ctx.now ?? Date.now();
  if (!coupon || coupon.is_active === false) return { ok: false, error: "كود الخصم غير صحيح" };

  if (coupon.starts_at) {
    const start = dayStart(coupon.starts_at);
    if (Number.isFinite(start) && start > now) return { ok: false, error: "هذا الكود لم يبدأ بعد" };
  }
  if (coupon.expires_at) {
    const end = dayEnd(coupon.expires_at);
    if (Number.isFinite(end) && end < now) return { ok: false, error: "انتهت صلاحية هذا الكود" };
  }
  if (Number(coupon.max_uses) > 0 && Number(coupon.used_count || 0) >= Number(coupon.max_uses)) {
    return { ok: false, error: "تم استعمال هذا الكود بالكامل" };
  }
  const perCustomer = round(coupon.max_uses_per_customer);
  if (perCustomer > 0 && round(ctx.customer_uses) >= perCustomer) {
    return { ok: false, error: `هذا الكود متاح ${perCustomer} مرة لكل زبون` };
  }
  if (coupon.first_order_only && round(ctx.customer_orders) > 0) {
    return { ok: false, error: "هذا الكود مخصص لأول طلب فقط" };
  }

  const base = round(subtotal);
  const min = round(coupon.min_subtotal);
  if (min > 0 && base < min) {
    return { ok: false, error: `هذا الكود يعمل للطلبات من ${min} دج` };
  }

  let target = base;
  if (couponHasScope(coupon)) {
    const eligible = eligibleCouponSubtotal(coupon, ctx.items || []);
    if (eligible <= 0) {
      return { ok: false, error: "هذا الكود لا ينطبق على المنتجات الموجودة في سلتك" };
    }
    target = Math.min(base, eligible);
  }

  const discount = computeCouponDiscount(coupon, target);
  if (discount <= 0) return { ok: false, error: "هذا الكود لا يوفر خصماً على طلبك" };
  return { ok: true, discount, eligible: target };
}