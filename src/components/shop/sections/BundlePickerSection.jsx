import { Check, Gift } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { formatMoney } from "@/lib/constants";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// باقات قابلة للتسمية: اسم، سعر، مبلغ وفر، ومنتجات مشمولة.
// اختيار الباقة يضبط كمية المنتج في الفورم ويمرّر الزائر إليه.
export default function BundlePickerSection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const product = ctx.product;
  const basePrice = Math.max(0, Number(ctx.unitPrice || product?.price) || 0);
  const bundles = (product?.quantity_prices || []).filter((bundle) => Number(bundle.price) > 0);
  if (!bundles.length) return null;

  const look = lookFor(theme);
  const active = Number(ctx.quantity) || 1;
  const anchor = ctx.anchor || "product-order";

  const choose = (quantity, bundle) => {
    ctx.setBundle?.(bundle || null);
    ctx.setQuantity?.(quantity);
    if (typeof document !== "undefined") {
      document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title || "اختر باقتك"} description={v.subtitle} theme={theme} />

      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {bundles.map((bundle, index) => {
          const selected = active === Number(bundle.min_quantity);
          const total = Number(bundle.price) * Number(bundle.min_quantity);
          const savings = Number(bundle.savings) || Math.max(0, basePrice * bundle.min_quantity - total);
          const items = bundle.bundle_items || [];
          return (
            <button
              key={`${bundle.min_quantity}-${index}`}
              type="button"
              onClick={() => choose(Number(bundle.min_quantity), bundle)}
              aria-pressed={selected}
              className={cn(
                "relative flex flex-col gap-2 border bg-[color:var(--shop-card)] p-3.5 text-start transition",
                look.card,
                radiusClassFor(theme),
                selected ? "border-[var(--shop-primary)] shadow-[0_0_0_1px_var(--shop-primary)]" : "border-black/10 hover:border-black/25",
              )}
            >
              {bundle.badge ? (
                <span
                  className="absolute -top-2 end-3 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: "var(--shop-primary)" }}
                >
                  {bundle.badge}
                </span>
              ) : null}

              <span className="flex items-center justify-between gap-2">
                <span className={cn("text-[13px] font-extrabold", look.ink)}>
                  {bundle.name || bundle.label || `باقة ${bundle.min_quantity}`}
                </span>
                <span
                  className={cn(
                    "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                    selected ? "border-[var(--shop-primary)] bg-[var(--shop-primary)] text-white" : "border-black/20",
                  )}
                >
                  {selected ? <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> : null}
                </span>
              </span>

              <span className="num text-[18px] font-extrabold" style={{ color: "var(--shop-primary)" }}>
                {formatMoney(total)}
              </span>
              <span className={cn("num text-[10.5px]", look.muted)}>
                {bundle.min_quantity} قطع · {formatMoney(bundle.price)} للقطعة
              </span>

              {savings > 0 ? (
                <span className="w-fit rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                  توفير {formatMoney(savings)}
                </span>
              ) : null}

              {items.length ? (
                <span className={cn("flex items-start gap-1 text-[10.5px] leading-relaxed", look.muted)}>
                  <Gift className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    تشمل: {items.map((item) => `${item.product_name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`).join("، ")}
                  </span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {v.note ? <p className={cn("mt-2.5 text-[11px]", look.muted)}>{v.note}</p> : null}
    </section>
  );
}