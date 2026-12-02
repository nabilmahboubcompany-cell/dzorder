const round = (value) => Math.round(Number(value) || 0);

// Preview context: the section renderers expect the same props the live page
// passes. In the editor the interactive parts are inert, so a merchant can never
// place an order from the preview.
export function buildPreviewContext(surface, preview = {}) {
  const product = preview.product || null;

  if (surface === "product" && product) {
    const variants = preview.variants || [];
    const variant = variants[0] || null;
    return {
      preview: true,
      product,
      variants,
      variant,
      variantId: variant?.id || "",
      setVariantId: () => {},
      quantity: 1,
      setQuantity: () => {},
      unitPrice: round(variant?.price || product.price),
      stock: product.has_variants ? round(variant?.stock_quantity) : round(product.stock_quantity),
      needsVariant: Boolean(product.has_variants),
      addToCart: () => false,
      scrollToOrder: () => {},
      reviews: preview.reviews || [],
      rating_average: preview.rating_average || 0,
      rating_count: preview.rating_count || 0,
    };
  }

  if (surface === "landing") {
    return {
      preview: true,
      product,
      landing: preview.landing || null,
      scrollToOrder: () => {},
    };
  }

  return {};
}