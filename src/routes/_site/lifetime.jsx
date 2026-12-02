import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { getLifetimeOffer } from "@/lib/lifetime-fns";
import { PLAN_CATALOG, formatPrice } from "@/lib/plans";
import OfferHero from "@/components/site/lifetime2/OfferHero";
import OfferValue from "@/components/site/lifetime2/OfferValue";
import OfferIncludes from "@/components/site/lifetime2/OfferIncludes";
import OfferSteps from "@/components/site/lifetime2/OfferSteps";
import LifetimeFaq from "@/components/site/lifetime/LifetimeFaq";
import LifetimeStickyBar from "@/components/site/lifetime/LifetimeStickyBar";
import SeatsMeter from "@/components/site/lifetime/SeatsMeter";
import Reveal from "@/components/site/Reveal";

const SITE_URL = "https://dzorder.base44.app";
const OG_IMAGE = "https://media.base44.com/images/public/6aff08308898e9b77946f83e/4d1886707_banner.png";

const TITLE = "عرض الإطلاق — اشتراك مدى الحياة بـ3,900 دج لأول 200 بائع | DzOrder";
const DESCRIPTION =
  "دفعة واحدة 3,900 دج، وكل منصة DzOrder لك مدى الحياة: طلبات وفريق ومتاجر ومخزون ومالية بلا حدود، بلا تجديد ولا تجربة. لأول 200 بائع فقط.";

export const Route = createFileRoute("/_site/lifetime")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/lifetime` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "عرض DzOrder مدى الحياة — 3,900 دج لأول 200 بائع" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/lifetime` }],
  }),
  // العرض اختياري في الجلب: عند التعذر تُستعمل القيم الافتراضية.
  loader: async () => {
    const offer = await getLifetimeOffer().catch(() => null);
    return { offer };
  },
  component: LifetimePage,
});

function LifetimePage() {
  const { offer } = Route.useLoaderData();
  const total = Number(offer?.total || 200);
  const left = Number(offer?.left ?? total);
  const percent = Math.min(100, Math.max(0, Number(offer?.percent) || 0));
  const price = Number(offer?.price || 3900);
  const open = offer ? offer.open !== false : true;
  const compareMonthly = PLAN_CATALOG.find((plan) => plan.slug === "advanced")?.price_monthly || 9900;

  return (
    <div className="bg-background pb-16 lg:pb-0">
      <OfferHero total={total} left={left} percent={percent} price={price} open={open} />

      <OfferValue price={price} compareMonthly={compareMonthly} />

      <Reveal>
        <OfferIncludes />
      </Reveal>

      <Reveal>
        <OfferSteps />
      </Reveal>

      <Reveal>
        <LifetimeFaq />
      </Reveal>

      <section className="relative isolate overflow-hidden bg-navy-950 py-16 text-white lg:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="dz-aurora dz-drift absolute -top-24 end-[-8%] h-[380px] w-[380px] rounded-full blur-[130px]" />
        </div>
        <div className="container-page relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <h2 className="font-display text-[clamp(1.8rem,4.2vw,3rem)] font-bold leading-[1.12] tracking-tight">
              {open ? `${left} مقعداً فقط… وبعدها يتقفل العرض` : "العرض مغلق — الخطط الشهرية متاحة"}
            </h2>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-white/60">
              {open
                ? `دفعة واحدة ${formatPrice(price)} دج، وتشتغل بكل المنصة بلا حدود — بلا تجديد وبلا عمولة على الطلبات.`
                : "تقدر تبدأ بتجربة 7 أيام ثم تختار الخطة الشهرية المناسبة لك."}
            </p>
            <div className="mt-7 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center">
              {open ? (
                <Link
                  to="/checkout/$planSlug"
                  params={{ planSlug: "lifetime" }}
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-8 text-[14px] font-semibold text-navy-950 transition-colors hover:bg-white/90"
                >
                  احجز مقعدي — {formatPrice(price)} دج
                  <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                </Link>
              ) : (
                <Link
                  to="/pricing"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-8 text-[14px] font-semibold text-navy-950"
                >
                  شوف الخطط
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              )}
              <Link
                to="/pricing"
                className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/25 px-7 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                قارن الخطط الشهرية
              </Link>
            </div>
          </div>

          <SeatsMeter total={total} left={left} percent={percent} className="max-w-sm" />
        </div>
      </section>

      <LifetimeStickyBar price={price} left={left} open={open} />
    </div>
  );
}