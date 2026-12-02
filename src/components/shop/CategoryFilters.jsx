import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// فلترة القسم: السعر والتوفر. القيم تُطبَّق بضغطة واحدة حتى لا يُرسل طلب مع كل حرف.
export default function CategoryFilters({ theme, t, value, priceRange, count, onChange }) {
  const look = lookFor(theme);
  const [min, setMin] = useState(value.min ? String(value.min) : "");
  const [max, setMax] = useState(value.max ? String(value.max) : "");
  const [stock, setStock] = useState(!!value.stock);

  useEffect(() => {
    setMin(value.min ? String(value.min) : "");
    setMax(value.max ? String(value.max) : "");
    setStock(!!value.stock);
  }, [value.min, value.max, value.stock]);

  const active = !!value.min || !!value.max || !!value.stock;

  const submit = (event) => {
    event.preventDefault();
    let nextMin = Math.max(0, Math.round(Number(min) || 0));
    let nextMax = Math.max(0, Math.round(Number(max) || 0));
    if (nextMin && nextMax && nextMin > nextMax) [nextMin, nextMax] = [nextMax, nextMin];
    onChange({ min: nextMin, max: nextMax, stock });
  };

  const toggleStock = () => {
    const next = !stock;
    setStock(next);
    onChange({ min: Math.round(Number(min) || 0), max: Math.round(Number(max) || 0), stock: next });
  };

  const reset = () => {
    setMin("");
    setMax("");
    setStock(false);
    onChange({ min: 0, max: 0, stock: false });
  };

  const inputClass = cn(
    "num w-20 border border-black/10 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold outline-none transition focus:border-black/30",
    look.chip,
  );

  return (
    <form
      onSubmit={submit}
      className={cn("flex flex-wrap items-center gap-2 border border-black/[0.07] bg-white/70 p-2", radiusClassFor(theme))}
    >
      <span className={cn("inline-flex items-center gap-1.5 ps-1 text-[11px] font-semibold", look.muted)}>
        <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
        {t("price")}
      </span>

      <input
        type="number"
        inputMode="numeric"
        min="0"
        value={min}
        onChange={(event) => setMin(event.target.value)}
        placeholder={priceRange?.min ? String(priceRange.min) : t("price_from")}
        aria-label={t("price_from")}
        className={inputClass}
      />
      <span className={cn("text-[11px]", look.muted)}>—</span>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        value={max}
        onChange={(event) => setMax(event.target.value)}
        placeholder={priceRange?.max ? String(priceRange.max) : t("price_to")}
        aria-label={t("price_to")}
        className={inputClass}
      />

      <button
        type="button"
        onClick={toggleStock}
        aria-pressed={stock}
        className={cn(
          "inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11.5px] font-semibold transition",
          look.chip,
          stock
            ? "border-transparent text-white"
            : "border-black/10 bg-white text-black/60 hover:border-black/25 hover:text-black/85",
        )}
        style={stock ? { backgroundColor: "var(--shop-primary)" } : undefined}
      >
        {t("in_stock_only")}
      </button>

      <button
        type="submit"
        className={cn("px-3.5 py-1.5 text-[11.5px] font-bold text-white transition hover:opacity-90", look.chip)}
        style={{ backgroundColor: "var(--shop-primary)" }}
      >
        {t("apply")}
      </button>

      {active ? (
        <button
          type="button"
          onClick={reset}
          className={cn("inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold hover:opacity-70", look.muted)}
        >
          <X className="h-3 w-3" /> {t("clear_filters")}
        </button>
      ) : null}

      <span className={cn("num ms-auto pe-1 text-[11px]", look.muted)}>
        {t("products_found").replace("{x}", count)}
      </span>
    </form>
  );
}