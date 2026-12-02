import { pushNotification } from "@/lib/ledger.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

// الحد الأدنى: للمتغير أولاً، ثم المنتج، ثم إعداد المتجر.
export const effectiveThreshold = (store, product, variant) => {
  const variantLimit = round(variant?.low_stock_threshold);
  if (variantLimit > 0) return variantLimit;
  const productLimit = round(product?.low_stock_threshold);
  if (productLimit > 0) return productLimit;
  return round(store?.low_stock_threshold ?? 5);
};

export const variantLabel = (variant) =>
  [variant?.size, variant?.color, variant?.weight].filter(Boolean).join(" / ") || "افتراضي";

/**
 * تنبيه فقط عند عبور الحد الأدنى (كان فوقه وأصبح عنده أو أقل)،
 * حتى لا يتكرر الإشعار مع كل عملية على الصنف نفسه.
 */
export async function notifyStockCrossings({ db, store, lines }) {
  for (const line of asArray(lines)) {
    try {
      const product = await db.Product.get(line.product_id);
      if (!product || product.track_inventory === false) continue;
      const variant = line.variant_id ? await db.ProductVariant.get(line.variant_id).catch(() => null) : null;
      const after = round(variant ? variant.stock_quantity : product.stock_quantity);
      const before = after + round(line.quantity);
      const threshold = effectiveThreshold(store, product, variant);
      if (!(before > threshold && after <= threshold)) continue;
      const label = variant ? `${product.name} — ${variantLabel(variant)}` : product.name;
      await pushNotification(db, {
        store_id: store.id,
        type: after <= 0 ? "out_of_stock" : "low_stock",
        title: after <= 0 ? "نفد مخزون صنف" : "مخزون منخفض",
        message: `${label} — الرصيد الحالي ${after} (الحد ${threshold})`,
        link: "/inventory",
      });
    } catch {
      // التنبيه لا يُفشل عملية الطلب.
    }
  }
}