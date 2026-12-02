import { Link } from "@tanstack/react-router";
import ProductOrderForm from "@/components/shop/ProductOrderForm";
import LandingOrderForm from "@/components/shop/LandingOrderForm";
import SectionHeading from "@/components/shop/SectionHeading";
import { Button } from "@/components/ui/button";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function OrderFormSection({ section, store, theme, t, ctx = {}, surface = "product" }) {
  const values = section.values || {};
  const {
    product,
    variant,
    quantity = 1,
    unitPrice = 0,
    landing,
    preview = false,
    setQuantity,
    allowQuantity = true,
    bump = null,
    bundle = null,
  } = ctx;
  if (!product) return null;

  const look = lookFor(theme);
  const anchor = surface === "landing" ? "landing-order" : "product-order";
  const hasHeading = Boolean(values.title || values.subtitle);

  return (
    <section id={anchor} className="scroll-mt-24 pt-8">
      {hasHeading ? (
        <SectionHeading title={values.title || ""} description={values.subtitle} theme={theme} />
      ) : null}

      <div className={cn("mx-auto max-w-2xl", hasHeading && "mt-4")}>
        {preview ? (
          <div className={cn("bg-white p-6 text-center", look.card, radiusClassFor(theme))}>
            <p className={cn("text-[13px] font-semibold", look.ink)}>نموذج الطلب</p>
            <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>
              يظهر للزبون كما هو في المتجر: الاسم، الهاتف، الولاية والعنوان، ثم تأكيد الطلب.
            </p>
          </div>
        ) : surface === "landing" ? (
          product.has_variants ? (
            <div className={cn("bg-white p-5 text-center", look.card, radiusClassFor(theme))}>
              <p className={cn("text-[13px] font-semibold", look.ink)}>هذا المنتج له مقاسات وألوان</p>
              <p className={cn("mt-1 text-[11.5px]", look.muted)}>اختر الخيار المناسب ثم أكمل الطلب.</p>
              <Button
                asChild
                className={cn("mt-4 w-full py-3 text-[13px] font-bold text-white hover:opacity-90", look.btn)}
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                <Link to="/shop/$slug/$productSlug" params={{ slug: store.slug, productSlug: product.slug }}>
                  اختر الخيارات
                </Link>
              </Button>
            </div>
          ) : (
            <LandingOrderForm
              store={store}
              product={product}
              orderForm={landing?.order_form}
              formSettings={landing?.form_settings || {}}
              landingSlug={landing?.slug || ""}
              bump={landing?.order_bump || null}
              upsell={landing?.order_upsell || null}
            />
          )
        ) : (
          <ProductOrderForm
            store={store}
            product={product}
            variant={variant}
            quantity={quantity}
            unitPrice={unitPrice}
            setQuantity={setQuantity}
            allowQuantity={allowQuantity}
            bump={bump}
            bundle={bundle}
          />
        )}
      </div>
    </section>
  );
}