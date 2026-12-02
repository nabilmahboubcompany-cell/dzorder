import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { getPublicProduct } from "@/lib/public-fns";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/constants";
import { tierPrice } from "@/lib/pricing";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import StoreBreadcrumbs from "@/components/shop/StoreBreadcrumbs";
import RelatedProducts from "@/components/shop/RelatedProducts";
import ProductInfoTabs from "@/components/shop/ProductInfoTabs";
import ProductReviews from "@/components/shop/ProductReviews";
import StickyBuyBar from "@/components/shop/StickyBuyBar";
import StoreTracking from "@/components/shop/StoreTracking";
import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import { trackPixel } from "@/lib/pixels";
import { resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { storeDir, storeT } from "@/lib/storefront-i18n";

export const Route = createFileRoute("/_site/shop/$slug/$productSlug")({
  loader: ({ params }) => getPublicProduct({ data: { slug: params.slug, productSlug: params.productSlug } }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? loaderData.page_seo?.title || `${loaderData.product.name} — ${loaderData.store.name}`
          : "المنتج غير متوفر",
      },
      {
        name: "description",
        content:
          loaderData?.page_seo?.description ||
          loaderData?.product.short_description?.slice(0, 160) ||
          loaderData?.product.description?.slice(0, 160) ||
          "اطلب الآن مع الدفع عند الاستلام.",
      },
      ...(loaderData?.page_seo?.image || loaderData?.product.images?.[0]
        ? [{ property: "og:image", content: loaderData.page_seo?.image || loaderData.product.images[0] }]
        : []),
      ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
    ],
    links: loaderData?.store?.logo_url ? [{ rel: "icon", href: loaderData.store.logo_url }] : [],
    scripts: loaderData
      ? [
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              name: loaderData.product.name,
              description: loaderData.product.short_description || loaderData.product.description || "",
              image: (loaderData.product.images || []).slice(0, 4),
              category: loaderData.product.category_name || undefined,
              brand: { "@type": "Brand", name: loaderData.store.name },
              offers: {
                "@type": "Offer",
                price: loaderData.product.price,
                priceCurrency: "DZD",
                availability:
                  loaderData.product.inventory_tracked && loaderData.product.stock_quantity <= 0
                    ? "https://schema.org/OutOfStock"
                    : "https://schema.org/InStock",
              },
              ...(loaderData.reviews?.length
                ? {
                    aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue:
                        Math.round(
                          (loaderData.reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
                            loaderData.reviews.length) *
                            10,
                        ) / 10,
                      reviewCount: loaderData.reviews.length,
                    },
                  }
                : {}),
            }),
          },
        ]
      : [],
  }),
  component: ProductPage,
});

function ProductPage() {
  const data = Route.useLoaderData();
  const navigate = useNavigate();
  const t = storeT(data?.store);
  const cart = useCart(data?.store?.slug || "");
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [bundle, setBundle] = useState(null);

  const variant = useMemo(
    () => data?.variants.find((item) => item.id === variantId) || null,
    [data, variantId],
  );

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">{t("product_unavailable")}</h1>
        <p className="mt-2 text-sm text-black/50">{t("product_unavailable_hint")}</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          {t("back_home")}
        </Link>
      </div>
    );
  }

  const { store, product } = data;
  const theme = resolveStoreTheme(store);
  const unitPrice = tierPrice(variant?.price ?? product.price, product.quantity_prices, quantity);
  const needsVariant = product.has_variants && !variant;
  // متجر بلا تتبّع مخزون: لا حد للكمية. متجر بلا حد: الكمية محصورة بالرصيد.
  const stock =
    product.inventory_tracked === false
      ? 999
      : product.has_variants
        ? variant?.stock_quantity ?? 0
        : product.stock_quantity;

  // الكمية محصورة بالمخزون أياً كان مصدرها: الباندل، الأزرار، أو ملخص الطلب.
  const setQuantitySafe = (value) =>
    setQuantity(Math.min(Math.max(1, Math.round(Number(value) || 1)), Math.max(1, stock)));

  const scrollToOrder = () =>
    document.getElementById("product-order")?.scrollIntoView({ behavior: "smooth", block: "start" });

  // الفورم في صفحة المنتج مفعّل: ننزل إليه. مغلق: نضيف للسلة وننتقل لصفحة السلة.
  const orderNow = () => {
    if (theme.quickCheckout) {
      scrollToOrder();
      return;
    }
    if (addToCart()) navigate({ to: "/shop/$slug/cart", params: { slug: store.slug } });
  };

  const addToCart = () => {
    if (product.has_variants && !variantId) {
      toast.error(t("pick_variant_first"));
      return false;
    }
    if (stock <= 0) {
      toast.error(t("sold_out"));
      return false;
    }
    cart.add({
      product_id: product.id,
      variant_id: variant?.id || "",
      variant_label: [variant?.size, variant?.color].filter(Boolean).join(" / "),
      name: product.name,
      image_url: product.images?.[0] || "",
      price: unitPrice,
      base_price: variant?.price ?? product.price,
      quantity_prices: product.quantity_prices || [],
      quantity: Math.min(quantity, stock),
      stock_quantity: stock,
    });
    trackPixel("AddToCart", { content_ids: [product.id], value: unitPrice * quantity, currency: "DZD" });
    return true;
  };

  const ctx = {
    product,
    variants: data.variants,
    variant,
    variantId,
    setVariantId,
    quantity,
    setQuantity: setQuantitySafe,
    bundle,
    setBundle,
    unitPrice,
    basePrice: variant?.price ?? product.price,
    stock,
    needsVariant,
    addToCart,
    scrollToOrder,
    orderNow,
    allowQuantity: theme.quantitySelector !== false,
    reviews: data.reviews || [],
    rating_average: data.rating_average || 0,
    rating_count: data.rating_count || 0,
    bump: data.bump || null,
    crossSell: data.cross_sell || [],
    anchor: "product-order",
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-0" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />
      <StoreTracking store={store} />

      <div className="container-page pt-5">
        <StoreBreadcrumbs
          store={store}
          theme={theme}
          t={t}
          items={[
            ...(data.category?.slug
              ? [
                  {
                    label: data.category.name,
                    to: "/shop/$slug/category/$categorySlug",
                    params: { slug: store.slug, categorySlug: data.category.slug },
                  },
                ]
              : []),
            { label: product.name },
          ]}
        />
      </div>

      <SectionsRenderer
        sections={
          theme.quickCheckout
            ? data.sections
            : (data.sections || []).filter((section) => section.type !== "order_form")
        }
        surface="product"
        ctx={ctx}
        store={store}
        products={data.products || []}
        categories={[]}
        theme={theme}
        t={t}
      />

      <ProductInfoTabs
        product={product}
        store={store}
        variants={data.variants || []}
        shippingPolicy={data.shipping_policy}
        returnsPolicy={data.returns_policy}
        questions={data.questions || []}
        t={t}
      />

      <div className="container-page mt-8">
        <ProductReviews
          store={store}
          product={product}
          reviews={data.reviews || []}
          ratingAverage={data.rating_average || 0}
          ratingCount={data.rating_count || 0}
        />
      </div>

      <RelatedProducts store={store} theme={theme} t={t} products={data.related || []} />

      <StoreFooter store={store} />

      <StickyBuyBar
        theme={theme}
        price={formatMoney(unitPrice * quantity)}
        label={theme.quickCheckout ? t("order_now") : t("add_to_cart")}
        note={needsVariant ? t("choose_variant_hint") : t("trust_cod_sub")}
        onClick={orderNow}
      />
    </div>
  );
}