import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function CtaSection({ section, theme, ctx = {} }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const solid = values.style !== "soft";

  const goToOrder = () => {
    if (ctx.scrollToOrder) {
      ctx.scrollToOrder();
      return;
    }
    document.getElementById("product-order")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="pt-8">
      <div
        className={cn("px-5 py-8 text-center sm:px-8 sm:py-10", radiusClassFor(theme))}
        style={solid ? { backgroundColor: "var(--shop-primary)" } : { backgroundColor: "var(--shop-surface-alt)" }}
      >
        {values.title ? (
          <h2 className={cn("font-display text-xl font-bold sm:text-2xl", solid ? "text-white" : look.ink)}>
            {values.title}
          </h2>
        ) : null}
        {values.subtitle ? (
          <p
            className={cn(
              "mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed",
              solid ? "text-white/85" : look.muted,
            )}
          >
            {values.subtitle}
          </p>
        ) : null}

        <button
          type="button"
          onClick={goToOrder}
          className={cn(
            "mt-5 px-6 py-3 text-[13px] font-bold transition-transform hover:-translate-y-0.5",
            look.btn,
            solid ? "bg-white text-black/85" : "text-white",
          )}
          style={solid ? undefined : { backgroundColor: "var(--shop-primary)" }}
        >
          {values.cta_label || "اطلب الآن"}
        </button>
      </div>
    </section>
  );
}