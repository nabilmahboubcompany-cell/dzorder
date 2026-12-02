import { ArrowLeft } from "lucide-react";
import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import LandingBlocks from "@/components/shop/LandingBlocks";

// خطوة محتوى داخل المسار: بلوكات جاهزة أو أقسام صفحة محفوظة، ثم زر ينتقل للخطوة التالية.
export default function FunnelStepView({ data, theme, t, onContinue }) {
  const step = data.current;
  const store = data.store;
  const ctx = {
    product: step.product,
    quantity: 1,
    setQuantity: () => {},
    unitPrice: step.product?.price || 0,
    scrollToOrder: onContinue,
    anchor: "funnel-checkout",
  };

  // فورم الطلب له خطوته الخاصة، فلا نعرضه داخل خطوة المحتوى.
  const sections = (step.sections || []).filter((section) => section.type !== "order_form");

  return (
    <div className="pb-12">
      {step.headline || step.subtitle ? (
        <div className="container-page pt-8 text-center sm:pt-12">
          {step.headline ? (
            <h1 className="mx-auto max-w-3xl text-balance font-display text-[clamp(1.7rem,1.2rem+2.2vw,2.8rem)] font-extrabold leading-[1.2] text-foreground">
              {step.headline}
            </h1>
          ) : null}
          {step.subtitle ? (
            <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">{step.subtitle}</p>
          ) : null}
        </div>
      ) : null}

      {step.blocks?.length ? <LandingBlocks blocks={step.blocks} theme={theme} onOrder={onContinue} /> : null}

      {sections.length ? (
        <div className="container-page">
          <SectionsRenderer
            sections={sections}
            surface={step.type === "product" ? "product" : "landing"}
            ctx={ctx}
            store={store}
            products={data.products || []}
            categories={[]}
            theme={theme}
            t={t}
          />
        </div>
      ) : null}

      <div className="container-page mt-8 max-w-xl">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-bold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          {step.cta_text || "متابعة"}
          <ArrowLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}