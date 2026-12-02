import { CheckCircle2, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import ProductGallery from "@/components/shop/ProductGallery";
import { formatMoney } from "@/lib/constants";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function OfferHeroSection({ section, store, theme, t, ctx = {} }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const { product, landing, scrollToOrder } = ctx;
  const dark = values.style !== "light";

  const images = [
    values.image,
    ...(landing?.images?.length ? landing.images : product?.images || []),
  ].filter(Boolean);
  const uniqueImages = [...new Set(images)];

  const title = values.title || landing?.headline || product?.name || store.name;
  const subtitle = values.subtitle || landing?.subheadline || product?.short_description || "";
  const price = Number(product?.price) || 0;
  const compareAt = Number(product?.compare_at_price) || 0;

  return (
    <section
      className={cn("relative overflow-hidden", !dark && "border-b border-black/[0.07]")}
      style={dark ? { backgroundColor: "var(--shop-secondary)" } : { backgroundColor: "var(--shop-bg)" }}
    >
      {dark ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 start-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full opacity-40"
          style={{ background: "radial-gradient(circle, var(--shop-primary) 0%, transparent 68%)" }}
        />
      ) : null}

      <div className="container-page relative grid items-center gap-7 py-9 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <div className={dark ? "text-white" : look.ink}>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 border px-3 py-1 text-[10.5px] font-semibold",
              look.chip,
              dark ? "border-white/20 bg-white/10 text-white/90 backdrop-blur" : "border-black/10 bg-white text-black/60",
            )}
          >
            <ShieldCheck className="h-3 w-3" /> {values.eyebrow || store.name}
          </span>

          <h1
            className={cn(
              "mt-3 font-display text-[1.7rem] font-extrabold leading-snug sm:text-[2.6rem]",
              look.boutique && "tracking-[0.03em]",
            )}
          >
            {title}
          </h1>

          {subtitle ? (
            <p
              className={cn(
                "mt-3 max-w-lg text-[13.5px] leading-relaxed sm:text-[15px]",
                dark ? "text-white/85" : look.muted,
              )}
            >
              {subtitle}
            </p>
          ) : null}

          {price > 0 ? (
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <p className="num font-display text-[1.7rem] font-extrabold leading-none">{formatMoney(price)}</p>
              {compareAt > price ? (
                <span className={cn("num text-sm line-through", dark ? "text-white/55" : "text-black/35")}>
                  {formatMoney(compareAt)}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={scrollToOrder}
              className={cn(
                "px-6 py-3 text-[13.5px] font-bold transition-transform hover:-translate-y-0.5",
                look.btn,
                dark ? "bg-white text-black/85" : "text-white",
              )}
              style={dark ? undefined : { backgroundColor: "var(--shop-primary)" }}
            >
              {values.cta_label || "اطلب الآن"}
            </button>
            <Link
              to="/shop/$slug"
              params={{ slug: store.slug }}
              className={cn(
                "border px-5 py-3 text-[13px] font-semibold transition-colors",
                look.btn,
                dark ? "border-white/35 text-white hover:bg-white/10" : "border-black/15 text-black/70 hover:bg-black/[0.03]",
              )}
            >
              زور المتجر
            </Link>
          </div>

          <div
            className={cn(
              "mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]",
              dark ? "text-white/70" : look.muted,
            )}
          >
            <span className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" /> {t("trust_delivery")}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" /> {t("trust_cod")}
            </span>
            {landing?.guarantee_text ? (
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> {landing.guarantee_text}
              </span>
            ) : null}
          </div>
        </div>

        <div
          className={cn(
            "p-2.5",
            radiusClassFor(theme),
            dark ? "bg-white shadow-[0_30px_70px_-40px_rgba(0,0,0,0.7)]" : "border border-black/[0.07] bg-white",
          )}
        >
          <ProductGallery images={uniqueImages} name={product?.name || store.name} theme={theme} />
        </div>
      </div>
    </section>
  );
}