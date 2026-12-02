import { useMemo, useState } from "react";
import { Search, ShoppingBag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Image } from "@/components/ui/image";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

// بيع متقاطع: منتجات تُقترح مع المنتج وبعد إضافته للسلة.
export default function CrossSellPicker({ products = [], value = [], onChange }) {
  const [query, setQuery] = useState("");
  const selected = new Set(value);

  const filtered = useMemo(
    () => products.filter((item) => !query || String(item.name || "").includes(query)).slice(0, 40),
    [products, query],
  );

  const toggle = (id) => {
    const next = selected.has(id) ? value.filter((item) => item !== id) : [...value, id].slice(0, 8);
    onChange(next);
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 font-display text-[14.5px] font-semibold text-foreground">
            <ShoppingBag className="h-4 w-4 text-primary" /> بيع متقاطع وترقية
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            منتجات تُقترح مع هذا المنتج وبعد إضافته للسلة — حتى 8 منتجات.
          </p>
        </div>
        <span className="num text-[11px] text-muted-foreground">{value.length} محدد</span>
      </div>

      <div className="relative mt-3">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن منتج…" className="h-8 ps-8 text-[12px]" />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-3 text-[11.5px] text-muted-foreground">لا منتجات أخرى بعد — أضف منتجاً آخر ليظهر هنا.</p>
      ) : (
        <div className="mt-2 max-h-56 space-y-1 overflow-y-auto pe-1">
          {filtered.map((item) => {
            const active = selected.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-start transition-colors",
                  active ? "border-primary bg-accent" : "border-transparent hover:bg-paper-2",
                )}
              >
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded bg-paper-2">
                  {item.image ? <Image src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-foreground">{item.name}</span>
                <span className="num shrink-0 text-[11px] text-muted-foreground">{formatMoney(item.price)}</span>
                <span
                  className={cn(
                    "grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] font-bold",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-line-strong text-transparent",
                  )}
                >
                  ✓
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}