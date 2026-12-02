import { Link } from "@tanstack/react-router";
import LandingOrderForm from "@/components/shop/LandingOrderForm";

// خطوة إتمام الطلب: نفس فورم الدفع عند الاستلام، مع العرض الإضافي وجلسة المسار.
export default function FunnelCheckoutStep({ data, sessionToken, onPlaced }) {
  const step = data.current;
  const store = data.store;
  const product = step.product;

  if (!product) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-sm text-muted-foreground">لم يُحدَّد منتج لهذه الخطوة بعد.</p>
      </div>
    );
  }

  if (product.has_variants) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <p className="font-display text-lg font-bold text-foreground">هذا المنتج له مقاسات وألوان</p>
        <p className="mt-1.5 text-sm text-muted-foreground">اختر الخيار المناسب ثم أكمل الطلب.</p>
        <Link
          to="/shop/$slug/$productSlug"
          params={{ slug: store.slug, productSlug: product.slug }}
          className="mt-5 inline-flex rounded-full px-6 py-3 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          اختر الخيارات
        </Link>
      </div>
    );
  }

  return (
    <div id="funnel-checkout" className="container-page max-w-2xl scroll-mt-20 pb-28 pt-8 sm:pt-10">
      {step.headline ? (
        <h1 className="text-center font-display text-[clamp(1.5rem,1.2rem+1.6vw,2.1rem)] font-extrabold leading-tight text-foreground">
          {step.headline}
        </h1>
      ) : null}
      {step.subtitle ? (
        <p className="mx-auto mt-2 max-w-lg text-center text-[13.5px] leading-relaxed text-muted-foreground">
          {step.subtitle}
        </p>
      ) : null}

      <div className="mt-5">
        <LandingOrderForm
          store={store}
          product={product}
          orderForm={store.product_form}
          landingSlug=""
          bump={step.bump || null}
          funnel={
            sessionToken
              ? {
                  id: data.funnel.id,
                  step_id: step.id,
                  step_index: step.index,
                  session_token: sessionToken,
                }
              : null
          }
          onPlaced={onPlaced}
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 p-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() =>
            document.getElementById("funnel-checkout")?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          className="w-full rounded-full py-3 text-[14px] font-bold text-white"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          أكمل الطلب — الدفع عند الاستلام
        </button>
      </div>
    </div>
  );
}