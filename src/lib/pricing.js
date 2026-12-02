export const normalizeTiers = (tiers) =>
  (Array.isArray(tiers) ? tiers : [])
    .map((tier) => ({
      min_quantity: Math.max(0, Math.round(Number(tier?.min_quantity) || 0)),
      price: Math.max(0, Math.round(Number(tier?.price) || 0)),
      // الباندل: اسم وشارة يختارهما التاجر وتظهر في صفحة المنتج.
      label: String(tier?.label || "").slice(0, 40),
      badge: String(tier?.badge || "").slice(0, 24),
      // باقة قابلة للتسمية: اسم، مبلغ الوفر، والمنتجات المشمولة.
      name: String(tier?.name || tier?.label || "").slice(0, 40),
      savings: Math.max(0, Math.round(Number(tier?.savings) || 0)),
      bundle_items: (Array.isArray(tier?.bundle_items) ? tier.bundle_items : [])
        .slice(0, 10)
        .map((item) => ({
          product_id: String(item?.product_id || "").slice(0, 64),
          product_name: String(item?.product_name || "").slice(0, 80),
          quantity: Math.max(1, Math.round(Number(item?.quantity) || 1)),
        })),
    }))
    .filter((tier) => tier.min_quantity > 1 && tier.price > 0)
    .sort((a, b) => a.min_quantity - b.min_quantity);

export function tierPrice(basePrice, tiers, quantity) {
  const base = Math.max(0, Math.round(Number(basePrice) || 0));
  const qty = Math.max(1, Math.round(Number(quantity) || 1));
  let price = base;
  for (const tier of normalizeTiers(tiers)) {
    if (qty >= tier.min_quantity && tier.price < price) price = tier.price;
  }
  return price;
}