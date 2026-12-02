import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

const money = (value) => `${Number(value || 0).toLocaleString("en-US")} د.ج`;

export default function StickyBuySection({ section, ctx = {} }) {
  const v = section.values || {};
  const product = ctx.product || null;
  const price = product?.price ?? 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3">
      <div className="pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-full border border-black/10 bg-white/95 px-3 py-2 shadow-lg backdrop-blur">
        <div className="min-w-0 ps-1">
          <p className="num text-[13px] font-bold text-black/85">{money(price)}</p>
          {v.note ? <p className="truncate text-[10.5px] text-black/45">{v.note}</p> : null}
        </div>
        <a
          href="#product-order"
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold text-white",
          )}
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {v.label || "اطلب الآن"}
        </a>
      </div>
    </div>
  );
}