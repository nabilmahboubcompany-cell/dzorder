import HeroSection from "@/components/shop/sections/HeroSection";
import ProductsSection from "@/components/shop/sections/ProductsSection";
import CategoriesSection from "@/components/shop/sections/CategoriesSection";
import BestsellersSection from "@/components/shop/sections/BestsellersSection";
import TestimonialsSection from "@/components/shop/sections/TestimonialsSection";
import BannerSection from "@/components/shop/sections/BannerSection";
import BenefitsSection from "@/components/shop/sections/BenefitsSection";
import FaqSection from "@/components/shop/sections/FaqSection";
import TextSection from "@/components/shop/sections/TextSection";
import OfferHeroSection from "@/components/shop/sections/OfferHeroSection";
import BuySection from "@/components/shop/sections/BuySection";
import OrderFormSection from "@/components/shop/sections/OrderFormSection";
import MediaTextSection from "@/components/shop/sections/MediaTextSection";
import CtaSection from "@/components/shop/sections/CtaSection";
import ReviewsSection from "@/components/shop/sections/ReviewsSection";
import LogosSection from "@/components/shop/sections/LogosSection";
import BentoSection from "@/components/shop/sections/BentoSection";
import CompareSection from "@/components/shop/sections/CompareSection";
import ReviewsWallSection from "@/components/shop/sections/ReviewsWallSection";
import StatsSection from "@/components/shop/sections/StatsSection";
import CountdownSection from "@/components/shop/sections/CountdownSection";
import VideoSection from "@/components/shop/sections/VideoSection";
import GallerySection from "@/components/shop/sections/GallerySection";
import MarqueeSection from "@/components/shop/sections/MarqueeSection";
import StickyBuySection from "@/components/shop/sections/StickyBuySection";
import TrustSection from "@/components/shop/sections/TrustSection";
import ShippingCalcSection from "@/components/shop/sections/ShippingCalcSection";
import SizeGuideSection from "@/components/shop/sections/SizeGuideSection";
import BundlesSection from "@/components/shop/sections/BundlesSection";
import BundlePickerSection from "@/components/shop/sections/BundlePickerSection";
import RelatedSection from "@/components/shop/sections/RelatedSection";
import NewsletterSection from "@/components/shop/sections/NewsletterSection";
import UgcSection from "@/components/shop/sections/UgcSection";
import BeforeAfterSection from "@/components/shop/sections/BeforeAfterSection";
import FeaturesIconsSection from "@/components/shop/sections/FeaturesIconsSection";
import TabsSection from "@/components/shop/sections/TabsSection";
import SpecsSection from "@/components/shop/sections/SpecsSection";
import QuantityPricesSection from "@/components/shop/sections/QuantityPricesSection";
import UrgencySection from "@/components/shop/sections/UrgencySection";
import WhatsappCtaSection from "@/components/shop/sections/WhatsappCtaSection";
import ColumnsTextSection from "@/components/shop/sections/ColumnsTextSection";
import TestimonialCarouselSection from "@/components/shop/sections/TestimonialCarouselSection";
import CodNoticeSection from "@/components/shop/sections/CodNoticeSection";
import ImageTextAltSection from "@/components/shop/sections/ImageTextAltSection";
import StorySection from "@/components/shop/sections/StorySection";
import SocialFollowSection from "@/components/shop/sections/SocialFollowSection";
import DividerSection from "@/components/shop/sections/DividerSection";
import RecentSalesSection from "@/components/shop/sections/RecentSalesSection";
import { cn } from "@/lib/utils";

const RENDERERS = {
  hero: HeroSection,
  offer_hero: OfferHeroSection,
  products: ProductsSection,
  categories: CategoriesSection,
  bestsellers: BestsellersSection,
  testimonials: TestimonialsSection,
  banner: BannerSection,
  benefits: BenefitsSection,
  media_text: MediaTextSection,
  cta: CtaSection,
  faq: FaqSection,
  reviews: ReviewsSection,
  text: TextSection,
  buy: BuySection,
  order_form: OrderFormSection,
  logos: LogosSection,
  bento: BentoSection,
  compare: CompareSection,
  reviews_wall: ReviewsWallSection,
  stats: StatsSection,
  countdown: CountdownSection,
  video: VideoSection,
  gallery: GallerySection,
  marquee: MarqueeSection,
  sticky_buy: StickyBuySection,
  trust: TrustSection,
  shipping_calc: ShippingCalcSection,
  size_guide: SizeGuideSection,
  bundles: BundlesSection,
  bundle_picker: BundlePickerSection,
  related: RelatedSection,
  newsletter: NewsletterSection,
  ugc: UgcSection,
  before_after: BeforeAfterSection,
  features_icons: FeaturesIconsSection,
  tabs: TabsSection,
  specs: SpecsSection,
  quantity_prices: QuantityPricesSection,
  urgency: UrgencySection,
  whatsapp_cta: WhatsappCtaSection,
  columns_text: ColumnsTextSection,
  testimonial_carousel: TestimonialCarouselSection,
  cod_notice: CodNoticeSection,
  image_text_alt: ImageTextAltSection,
  story: StorySection,
  social_follow: SocialFollowSection,
  divider: DividerSection,
  recent_sales: RecentSalesSection,
};

// Sections that own their full-width surface (a hero band, a dark offer hero).
const FULL_BLEED = new Set(["offer_hero", "marquee", "sticky_buy"]);

// تحكم الاستجابة لكل قسم من إعدادات المحرر.
const responsiveClass = (values = {}) => {
  if (values.hide_mobile && values.hide_desktop) return "hidden";
  if (values.hide_mobile) return "hidden sm:block";
  if (values.hide_desktop) return "block sm:hidden";
  return "";
};

const PADDING_CLASS = { none: "py-0", compact: "py-3", normal: "", roomy: "py-10 sm:py-14" };
const BACKGROUND_CLASS = { soft: "bg-black/[0.03]", ink: "bg-ink text-white" };
const ANIMATION_CLASS = { fade: "dz-anim-fade", zoom: "dz-anim-zoom", slide: "dz-anim-slide" };

// خلفية مخصّصة تُطبَّق كنمط سطري آمن (لون HEX أو مزيج من لون المتجر).
const backgroundStyle = (style = {}) => {
  if (style.background === "custom" && style.bg_color) return { backgroundColor: style.bg_color };
  if (style.background === "tint") return { backgroundColor: "color-mix(in srgb, var(--shop-primary) 8%, transparent)" };
  return undefined;
};

const sectionWrapperClass = (section) =>
  cn(
    responsiveClass(section.values),
    PADDING_CLASS[section.style?.padding] || "",
    BACKGROUND_CLASS[section.style?.background] || "",
    section.style?.align === "center" && "text-center",
    ANIMATION_CLASS[section.style?.animation] || "",
  );

export default function SectionsRenderer({
  sections = [],
  surface = "home",
  ctx = {},
  store,
  products,
  categories,
  testimonials,
  theme,
  t,
  onAdd,
}) {
  return (
    <>
      {sections.map((section) => {
        const Component = RENDERERS[section.type];
        if (!Component || section.hidden) return null;

        const node = (
          <Component
            section={section}
            surface={surface}
            ctx={ctx}
            store={store}
            products={products}
            categories={categories}
            testimonials={testimonials}
            theme={theme}
            t={t}
            onAdd={onAdd}
          />
        );

        if (FULL_BLEED.has(section.type)) {
          return (
            <div key={section.id} className={sectionWrapperClass(section)} style={backgroundStyle(section.style)}>
              {node}
            </div>
          );
        }

        return (
          <div key={section.id} className={cn("container-page", sectionWrapperClass(section))} style={backgroundStyle(section.style)}>
            {node}
          </div>
        );
      })}
    </>
  );
}