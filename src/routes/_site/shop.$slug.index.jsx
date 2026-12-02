import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Package, Phone } from "lucide-react";
import { toast } from "sonner";
import { getPublicStore } from "@/lib/public-fns";
import { useCart } from "@/lib/cart";
import { Image } from "@/components/ui/image";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import StoreTrustBar from "@/components/shop/StoreTrustBar";
import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import StoreTracking from "@/components/shop/StoreTracking";
import { resolveDocument } from "@/lib/theme-sections";
import { trackPixel } from "@/lib/pixels";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { lookFor, radiusClassFor, resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/shop/$slug/")({
  loader: ({ params }) => getPublicStore({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? loaderData.home_seo?.title || `${loaderData.store.name} — متجر إلكتروني`
          : "المتجر غير متوفر",
      },
      {
        name: "description",
        content:
          loaderData?.home_seo?.description ||
          loaderData?.store.description?.slice(0, 160) ||
          "تسوّق أونلاين مع التوصيل إلى كل الولايات والدفع عند الاستلام.",
      },
      ...(loaderData?.home_seo?.image || loaderData?.store.logo_url
        ? [{ property: "og:image", content: loaderData.home_seo?.image || loaderData.store.logo_url }]
        : []),
    ],
    links: loaderData?.store.appearance?.favicon_url || loaderData?.store.logo_url
      ? [{ rel: "icon", href: loaderData.store.appearance?.favicon_url || loaderData.store.logo_url }]
      : [],
  }),
  component: StorefrontPage,
});

function StorefrontPage() {
  const data = Route.useLoaderData();
  const t = storeT(data?.store);
  const cart = useCart(data?.store?.slug || "");

  const theme = useMemo(() => resolveStoreTheme(data?.store || {}), [data?.store]);
  const look = lookFor(theme);

  const sections = useMemo(
    () => resolveDocument(data?.home_document, "home", data?.store?.template || "dawn"),
    [data?.home_document, data?.store?.template],
  );

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">{t("store_unavailable")}</h1>
        <p className="mt-2 text-sm text-black/50">{t("product_unavailable_hint")}</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          {t("back_home")}
        </Link>
      </div>
    );
  }

  const { store, categories } = data;

  const quickAdd = (product) => {
    if (product.has_variants) return;
    cart.add({
      product_id: product.id,
      variant_id: "",
      variant_label: "",
      name: product.name,
      image_url: product.images?.[0] || "",
      price: product.price,
      quantity: 1,
      stock_quantity: product.stock_quantity,
    });
    trackPixel("AddToCart", { content_ids: [product.id], value: product.price, currency: "DZD" });
    toast.success(t("added_to_cart"));
  };

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />
      <StoreTracking store={store} />

      <div className="container-page">
        {/* Store identity */}
        <div
          className={cn(
            "relative z-10 mt-4 flex flex-wrap items-center gap-4 bg-white p-4 sm:p-5",
            look.card,
            radiusClassFor(theme),
            "shadow-[0_18px_40px_-34px_rgba(17,19,24,0.6)]",
          )}
        >
          <div
            className={cn(
              "h-16 w-16 shrink-0 overflow-hidden bg-black/[0.04] sm:h-20 sm:w-20",
              look.boutique ? "rounded-full" : radiusClassFor(theme),
            )}
          >
            {store.logo_url ? (
              <Image src={store.logo_url} alt={store.name} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-black/25">
                <Package className="h-7 w-7" strokeWidth={1.5} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className={cn("font-display text-xl font-bold leading-tight sm:text-2xl", look.ink, look.boutique && "tracking-[0.04em]")}>
              {store.name}
            </h1>
            <p className={cn("mt-1 line-clamp-2 text-[12.5px] leading-relaxed", look.muted)}>
              {store.description || t("footer_fallback")}
            </p>
            <div className={cn("mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]", look.muted)}>
              {store.wilaya_name ? (
                <span className="inline-flex items-center gap-1">
                  <Package className="h-3 w-3" strokeWidth={1.75} /> {store.wilaya_name}
                </span>
              ) : null}
              {store.phone ? (
                <a href={`tel:${store.phone}`} className="inline-flex items-center gap-1 hover:opacity-70" dir="ltr">
                  <Phone className="h-3 w-3" /> {store.phone}
                </a>
              ) : null}
            </div>
          </div>

          {store.whatsapp ? (
            <a
              href={`https://wa.me/${String(store.whatsapp).replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90",
                look.btn,
              )}
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              <MessageCircle className="h-4 w-4" /> {t("whatsapp")}
            </a>
          ) : null}
        </div>

        <StoreTrustBar store={store} theme={theme} t={t} className="mt-3" />

      </div>

      <SectionsRenderer
        sections={sections}
        surface="home"
        store={store}
        products={data.products}
        categories={categories}
        testimonials={data.testimonials || []}
        theme={theme}
        t={t}
        onAdd={quickAdd}
      />

      <StoreFooter store={store} />
    </div>
  );
}