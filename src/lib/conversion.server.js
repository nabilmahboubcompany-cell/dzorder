// حلّ العروض على الخادم: الأسعار تُقرأ من الكيانات المحفوظة، لا من المتصفح.
import { offerPrice } from "@/lib/conversion";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const sellable = (product, store) =>
  !!product &&
  product.is_active !== false &&
  product.store_id === store.id &&
  !product.has_variants &&
  (store.inventory_tracking_enabled === false || product.track_inventory === false || round(product.stock_quantity) >= 1);

// العرض الإضافي داخل الفورم (Order Bump).
export async function resolveBumpOffer(db, store, offer) {
  if (!offer || offer.is_active === false) return null;
  const product = await db.Product.get(offer.product_id).catch(() => null);
  if (!sellable(product, store)) return null;
  const price = offerPrice(product.price, offer.price_override, offer.discount_percent);
  if (price <= 0) return null;
  return {
    id: offer.id,
    product_id: product.id,
    name: product.name,
    image: offer.image_url || product.images?.[0] || "",
    title: offer.title || "",
    description: offer.description || "",
    price,
    compare_price: round(product.price),
    discount_percent: round(offer.discount_percent),
  };
}

// العرض بعد الطلب (Upsell) مع بديله الأخف (Downsell).
export async function resolveUpsellOffer(db, store, offer) {
  if (!offer || offer.is_active === false) return null;
  const product = await db.Product.get(offer.product_id).catch(() => null);
  if (!sellable(product, store)) return null;
  const price = offerPrice(product.price, offer.price_override, offer.discount_percent);
  if (price <= 0) return null;

  let downsell = null;
  if (offer.downsell_product_id) {
    const downProduct = await db.Product.get(offer.downsell_product_id).catch(() => null);
    if (sellable(downProduct, store)) {
      const downPrice = offerPrice(downProduct.price, 0, 0);
      if (downPrice > 0) {
        downsell = {
          product_id: downProduct.id,
          name: downProduct.name,
          image: downProduct.images?.[0] || "",
          title: offer.downsell_title || "",
          price: downPrice,
          compare_price: round(downProduct.price),
        };
      }
    }
  }

  return {
    id: offer.id,
    product_id: product.id,
    name: product.name,
    image: product.images?.[0] || "",
    title: offer.title || "",
    description: offer.description || "",
    price,
    compare_price: round(product.price),
    discount_percent: round(offer.discount_percent),
    downsell,
  };
}

export async function firstUpsellOffer(db, storeId) {
  const rows = asArray(
    await db.UpsellOffer.filter(
      { store_id: storeId, is_active: true, trigger: "order_placed" },
      { sort: "sort_order", limit: 10 },
    ),
  );
  return rows[0] || null;
}