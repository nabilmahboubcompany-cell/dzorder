import { createFileRoute } from "@tanstack/react-router";
import HomeHeroPro from "@/components/site/home2/HomeHeroPro";
import StatsBand from "@/components/site/home2/StatsBand";
import ModulesGrid from "@/components/site/home2/ModulesGrid";
import StepsBand from "@/components/site/home2/StepsBand";
import TemplatesBand from "@/components/site/home2/TemplatesBand";
import LifetimeTeaser from "@/components/site/home2/LifetimeTeaser";
import { PricingPreview } from "@/components/site/PricingPreview";
import { Testimonials } from "@/components/site/Testimonials";
import { FaqSection } from "@/components/site/FaqSection";
import { SiteCta } from "@/components/site/SiteCta";
import Reveal from "@/components/site/Reveal";
import { getPublicContent } from "@/lib/public-fns";
import { getLifetimeOffer } from "@/lib/lifetime-fns";

const SITE_URL = "https://dzorder.base44.app";
const OG_IMAGE = "https://media.base44.com/images/public/6aff08308898e9b77946f83e/4d1886707_banner.png";

const TITLE = "DzOrder — كل طلباتك ومخزونك وفلوسك في لوحة واحدة";
const DESCRIPTION =
  "منصة جزائرية للبائع: طلبات فيسبوك وإنستغرام، تأكيد بالهاتف، مخزون، شركات توصيل، سواق، ومالية — بلا عمولة على الطلبات. جرّب 7 أيام مجاناً.";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "DzOrder — لوحة تحكم البائع الجزائري" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
  }),
  // محتوى تسويقي فقط: إن تعذر جلبه تُعرض الصفحة بقيمها الافتراضية بدل خطأ.
  loader: async () => {
    const [content, offer] = await Promise.all([
      getPublicContent().catch(() => null),
      getLifetimeOffer().catch(() => null),
    ]);
    return { content, offer };
  },
  component: HomePage,
});

function HomePage() {
  const { content, offer } = Route.useLoaderData();

  return (
    <>
      <HomeHeroPro trialDays={content?.trial_days || 7} />
      <StatsBand />
      <ModulesGrid />
      <Reveal>
        <StepsBand />
      </Reveal>
      <Reveal>
        <TemplatesBand />
      </Reveal>
      <Reveal>
        <LifetimeTeaser
          price={offer?.price}
          left={offer?.left}
          total={offer?.total}
          percent={offer?.percent}
          open={offer ? offer.open !== false : true}
        />
      </Reveal>
      <Reveal>
        <PricingPreview />
      </Reveal>
      <Reveal>
        <Testimonials items={content?.testimonials ?? []} />
      </Reveal>
      <Reveal>
        <FaqSection items={content?.faqs?.length ? content.faqs : undefined} />
      </Reveal>
      <Reveal>
        <SiteCta />
      </Reveal>
    </>
  );
}