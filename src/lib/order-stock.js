const asArray = (value) => (Array.isArray(value) ? value : value?.items ?? []);
const stockOf = (record) => Math.max(0, Math.floor(Number(record?.stock_quantity) || 0));
// منتج أوقف التاجر تتبّع مخزونه يُباع بلا حد ولا يُحجز له رصيد.
const tracksStock = (product) => product?.track_inventory !== false;

/**
 * Validate every order line before any stock write begins.
 * Product stock is the aggregate stock for all variants, so both the variant
 * balance and the product aggregate are checked.
 */
export function validateOrderStock({ items, products, variants, storeId }) {
  const productById = new Map(asArray(products).map((item) => [item.id, item]));
  const variantById = new Map(asArray(variants).map((item) => [item.id, item]));
  const productTotals = new Map();
  const variantTotals = new Map();

  for (const item of asArray(items)) {
    const quantity = Number(item.quantity);
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new Error("كمية أحد عناصر الطلب غير صالحة");
    }

    const product = productById.get(item.product_id);
    if (!product || product.store_id !== storeId) {
      throw new Error("أحد منتجات الطلب لم يعد متاحاً في هذا المتجر");
    }

    if (!tracksStock(product)) continue;

    productTotals.set(product.id, (productTotals.get(product.id) || 0) + quantity);

    if (item.variant_id) {
      const variant = variantById.get(item.variant_id);
      if (!variant || variant.store_id !== storeId || variant.product_id !== product.id) {
        throw new Error(`الخيار المحدد للمنتج «${product.name || item.product_name || ""}» لم يعد صالحاً`);
      }
      variantTotals.set(variant.id, (variantTotals.get(variant.id) || 0) + quantity);
    }
  }

  for (const [productId, required] of productTotals) {
    const product = productById.get(productId);
    const available = stockOf(product);
    if (available < required) {
      throw new Error(`المخزون غير كافٍ للمنتج «${product.name || ""}»: المتوفر ${available} والمطلوب ${required}`);
    }
  }

  for (const [variantId, required] of variantTotals) {
    const variant = variantById.get(variantId);
    const available = stockOf(variant);
    if (available < required) {
      const product = productById.get(variant.product_id);
      const label = [variant.size, variant.color].filter(Boolean).join(" / ") || "الخيار المحدد";
      throw new Error(`المخزون غير كافٍ لـ «${product?.name || ""} — ${label}»: المتوفر ${available} والمطلوب ${required}`);
    }
  }

  return { productTotals, variantTotals };
}