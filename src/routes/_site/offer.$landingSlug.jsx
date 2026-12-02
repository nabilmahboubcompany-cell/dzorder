import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getPublicLanding } from "@/lib/public-fns";
import { resolveExperimentVariant, trackExperimentView } from "@/lib/growth-fns";
import { formatMoney } from "@/lib/constants";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreTracking from "@/components/shop/StoreTracking";
import StoreFooter from "@/components/shop/StoreFooter";
import StickyBuyBar from "@/components/shop/StickyBuyBar";
import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import LandingBlocks from "@/components/shop/LandingBlocks";
import { resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { storeDir, storeT } from "@/lib/storefront-i18n";

export const Route = createFileRoute("/_site/offer/$landingSlug")({
  loader: ({ params }) => getPublicLanding({ data: { landingSlug: params.landingSlug } }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? loaderData.page_seo?.title ||
            loaderData.landing.seo_title ||
            `${loaderData.landing.headline} — ${loaderData.store.name}`
          : "الصفحة غير متوفرة",
      },
      {
        name: "description",
        content:
          loaderData?.page_seo?.description ||
          loaderData?.landing.seo_description ||
          loaderData?.landing.subheadline?.slice(0, 160) ||
          loaderData?.product.short_description?.slice(0, 160) ||
          "اطلب الآن مع الدفع عند الاستلام.",
      },
      ...(loaderData?.page_seo?.image || loaderData?.landing.share_image || loaderData?.landing.images?.[0]
        ? [
            {
              property: "og:image",
              content:
                loaderData.page_seo?.image || loaderData.landing.share_image || loaderData.landing.images[0],
            },
          ]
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
              name: loaderData.landing.headline || loaderData.product.name,
              description: loaderData.landing.seo_description || loaderData.landing.subheadline || "",
              image: [loaderData.landing.share_image, ...(loaderData.landing.images || [])].filter(Boolean).slice(0, 4),
              brand: { "@type": "Brand", name: loaderData.store.name },
              offers: {
                "@type": "Offer",
                price: loaderData.product.price,
                priceCurrency: "DZD",
                availability: "https://schema.org/InStock",
              },
            }),
          },
        ]
      : [],
  }),
  component: LandingPage,
});

function LandingPage() {
  const data = Route.useLoaderData();
  const t = storeT(data?.store);
  const resolveVariant = useServerFn(resolveExperimentVariant);
  const trackView = useServerFn(trackExperimentView);
  const slug = data?.landing?.slug;

  // توزيع زيارات اختبار A/B: يبقى الزائر على نسخته، وتُحتسب زيارته مرة واحدة في الجلسة.
  useEffect(() => {
    if (!slug) return undefined;
    let cancelled = false;
    resolveVariant({ data: { slug } })
      .then((experiment) => {
        if (!experiment || cancelled) return;
        const key = `dz_ab_${experiment.experiment_id}`;
        let variant = null;
        try {
          variant = window.localStorage.getItem(key);
        } catch {
          variant = null;
        }
        if (!variant) {
          variant = Math.random() * 100 < experiment.split ? "a" : "b";
          try {
            window.localStorage.setItem(key, variant);
          } catch {
            /* التخزين المحلي غير متاح */
          }
        }
        if (variant === "b" && experiment.variant === "a") {
          window.location.replace(`/offer/${experiment.slug_b}`);
          return;
        }
        const seenKey = `dz_ab_view_${experiment.experiment_id}_${variant}`;
        try {
          if (window.sessionStorage.getItem(seenKey)) return;
          window.sessionStorage.setItem(seenKey, "1");
        } catch {
          return;
        }
        trackView({ data: { experiment_id: experiment.experiment_id, variant } }).catch(() => {});
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">الصفحة غير متوفرة</h1>
        <p className="mt-2 text-sm text-black/50">هذه الصفحة غير منشورة أو تم حذفها.</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const { store, product, landing } = data;
  const theme = resolveStoreTheme(store);

  const scrollToOrder = () =>
    document.getElementById("landing-order")?.scrollIntoView({ behavior: "smooth", block: "start" });

  const ctx = { product, landing, scrollToOrder };

  // صفحة مبنية بالبلوكات: الصور والعناوين كما رتّبها التاجر، ثم نموذج الطلب دائماً.
  // إن نُشرت الصفحة من محرر الأقسام، فمستند الأقسام هو المصدر.
  const blocks = landing.blocks || [];
  const useSections = data.hasSavedDocument === true || !blocks.length;
  const orderFormSection = [
    {
      id: "landing_order",
      type: "order_form",
      values: {
        title: landing.order_form?.title || "",
        subtitle: landing.order_form?.subtitle || "",
      },
    },
  ];

  return (
    <div className="min-h-screen pb-24 lg:pb-0" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />
      <StoreTracking store={store} />

      {!useSections ? (
        <>
          <LandingBlocks blocks={blocks} theme={theme} onOrder={scrollToOrder} />
          <SectionsRenderer
            sections={orderFormSection}
            surface="landing"
            ctx={ctx}
            store={store}
            products={data.products || []}
            categories={[]}
            theme={theme}
            t={t}
          />
        </>
      ) : (
        <SectionsRenderer
          sections={data.sections}
          surface="landing"
          ctx={ctx}
          store={store}
          products={data.products || []}
          categories={[]}
          theme={theme}
          t={t}
        />
      )}

      <StoreFooter store={store} />

      <StickyBuyBar
        theme={theme}
        price={formatMoney(product.price)}
        label={landing.cta_text || t("order_now")}
        note={t("trust_cod_sub")}
        onClick={scrollToOrder}
      />
    </div>
  );
}