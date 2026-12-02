import { createFileRoute } from "@tanstack/react-router";
import FeaturesHero from "@/components/site/features/FeaturesHero";
import FeaturesNav from "@/components/site/features/FeaturesNav";
import FeatureModules from "@/components/site/features/FeatureModules";
import FeatureDeepDive from "@/components/site/features/FeatureDeepDive";
import StationsFlow from "@/components/site/home/StationsFlow";
import IntegrationsStrip from "@/components/site/IntegrationsStrip";
import PartnersStrip from "@/components/site/PartnersStrip";
import { PricingPreview } from "@/components/site/PricingPreview";
import { FaqSection } from "@/components/site/FaqSection";
import { SiteCta } from "@/components/site/SiteCta";
import Reveal from "@/components/site/Reveal";

export const Route = createFileRoute("/_site/features")({
  head: () => ({
    meta: [
      { title: "مميزات DzOrder — الطلبات والمخزون والتوصيل والمالية في منصة واحدة" },
      {
        name: "description",
        content:
          "جولة كاملة في وحدات DzOrder: إدارة الطلبات والتأكيد، المتجر وصفحات الهبوط، المخزون والباركود ونقطة البيع، التوصيل والتتبع، السواق والتسويات، والمالية والربح الحقيقي.",
      },
      { property: "og:title", content: "مميزات DzOrder — كل وحدات المنصة في صفحة واحدة" },
      {
        property: "og:description",
        content: "ثمانية أنظمة تشتغل مع بعضها: الطلبات، المتجر، المخزون، التوصيل، السواق، المالية، التسويق، والفريق.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://dzorder.base44.app/features" },
    ],
    links: [{ rel: "canonical", href: "https://dzorder.base44.app/features" }],
  }),
  component: FeaturesPage,
});

function FeaturesPage() {
  return (
    <>
      <FeaturesHero />
      <FeaturesNav />
      <FeatureModules />
      <FeatureDeepDive />
      <Reveal>
        <StationsFlow />
      </Reveal>
      <Reveal>
        <IntegrationsStrip />
      </Reveal>
      <Reveal>
        <PartnersStrip />
      </Reveal>
      <Reveal>
        <PricingPreview />
      </Reveal>
      <Reveal>
        <FaqSection />
      </Reveal>
      <Reveal>
        <SiteCta />
      </Reveal>
    </>
  );
}