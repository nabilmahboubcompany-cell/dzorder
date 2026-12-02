import { Check } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// الباندلز والعروض: بطاقات كمية يضبطها التاجر من المنتج، وسعرها الحقيقي
// يأتي من نفس أسعار الكمية التي يحسبها الخادم في الطلب.
export default function BundlePicker({ bundles = [], quantity = 1, basePrice = 0, onChange, theme, t }) {
  const look = lookFor(theme);
  const base = Math.max(0, Number(basePrice) || 0);
  const options = [
    { min_quantity: 1, price: base, label: "", badge: "" },
    ...bundles.filter((bundle) => bundle.min_quantity > 1),
  ];

  if (options.length < 2) return null;

  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className={cn("text-[12px] font-bold", look.ink)}>{t("bundles_title")}</p>
        <p className={cn("text-[10.5px]", look.muted)}>{t("bundles_hint")}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const active = Number(quantity) === option.min_quantity;
          const total = option.price * option.min_quantity;
          const saving = base > option.price ? Math.round((1 - option.price / base) * 100) : 0;
          return (
            <button
              key={option.min_quantity}
              type="button"
              onClick={() => onChange?.(option.min_quantity)}
              aria-pressed={active}
              className={cn(
                "relative flex flex-col gap-1 border bg-white p-3 text-start transition",
                radiusClassFor(theme),
                active ? "border-[var(--shop-primary)] shadow-[0_0_0_1px_var(--shop-primary)]" : "border-black/10 hover:border-black/25",
              )}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                    active ? "border-[var(--shop-primary)] bg-[var(--shop-primary)] text-white" : "border-black/20",
                  )}
                >
                  {active ? <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> : null}
                </span>
                <span className={cn("num text-[12.5px] font-bold", look.ink)}>
                  {option.min_quantity} {t("bundle_pieces")}
                </span>
                {option.label ? (
                  <span className={cn("truncate text-[11px]", look.muted)}>{option.label}</span>
                ) : null}
              </span>

              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="num text-[15px] font-extrabold" style={{ color: "var(--shop-primary)" }}>
                  {formatMoney(total)}
                </span>
                <span className={cn("num text-[10.5px]", look.muted)}>
                  ({formatMoney(option.price)} / {t("bundle_piece")})
                </span>
              </span>

              {saving > 0 ? (
                <span className="absolute -top-2 end-2 rounded bg-red-50 px-1.5 py-0.5 text-[9.5px] font-bold text-red-600">
                  {option.badge || `${t("bundle_save")} ${saving}%`}
                </span>
              ) : option.badge ? (
                <span
                  className="absolute -top-2 end-2 rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white"
                  style={{ backgroundColor: "var(--shop-primary)" }}
                >
                  {option.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}