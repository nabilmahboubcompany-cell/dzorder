import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const money = (value) => `${Number(value || 0).toLocaleString("en-US")} د.ج`;

export default function BundlesSection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const bundles = (ctx.product?.quantity_prices || []).filter((bundle) => Number(bundle.price) > 0);
  if (!bundles.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {bundles.map((bundle, index) => (
          <a
            key={index}
            href="#product-order"
            className={cn(
              "relative block bg-[color:var(--shop-card)] p-3.5 text-center transition-transform hover:-translate-y-0.5",
              look.card,
              radiusClassFor(theme),
            )}
            style={index === bundles.length - 1 ? { boxShadow: "0 0 0 2px var(--shop-primary)" } : undefined}
          >
            {bundle.badge ? (
              <span
                className="absolute -top-2 start-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                {bundle.badge}
              </span>
            ) : null}
            <p className={cn("text-[12px] font-semibold", look.ink)}>{bundle.label || `اشترِ ${bundle.min_quantity}`}</p>
            <p className="num mt-1 text-[15px] font-extrabold" style={{ color: "var(--shop-primary)" }}>
              {money(bundle.price)}
            </p>
            <p className={cn("mt-0.5 text-[10.5px]", look.muted)}>{bundle.min_quantity} وحدات</p>
          </a>
        ))}
      </div>
    </section>
  );
}