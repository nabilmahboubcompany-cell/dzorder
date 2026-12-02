import { Package } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

function StockChip({ product }) {
  if (!product.track_inventory) return null;
  const stock = Number(product.stock_quantity) || 0;
  return (
    <span
      className={cn(
        "num rounded-full px-2 py-0.5 text-[10.5px] font-medium",
        stock > 0 ? "chip-neutral" : "chip-danger",
      )}
    >
      {stock > 0 ? `المخزون ${stock}` : "نفد المخزون"}
    </span>
  );
}

export default function PosProductGrid({ products = [], onPick, loading = false, disabled = false }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="shimmer h-[92px] rounded-lg" />
        ))}
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="rounded-lg border border-dashed border-line-strong bg-card px-4 py-10 text-center">
        <Package className="mx-auto h-6 w-6 text-muted-foreground/50" strokeWidth={1.5} />
        <p className="mt-2 text-[12.5px] text-muted-foreground">لم يُعثر على المنتج</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {products.map((product) => (
        <div key={product.id} className="rounded-lg border border-border bg-card p-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick?.(product, null)}
            className="flex w-full items-start gap-2 text-start disabled:opacity-50"
          >
            {product.image ? (
              <img src={product.image} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-paper-2 text-muted-foreground/60">
                <Package className="h-4 w-4" strokeWidth={1.5} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-medium text-foreground">{product.name}</span>
              <span className="num mt-0.5 block text-[11.5px] font-semibold text-primary">
                {formatMoney(product.price)}
              </span>
              <span className="mt-1 block">
                <StockChip product={product} />
              </span>
            </span>
          </button>

          {product.has_variants && product.variants?.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onPick?.(product, variant)}
                  className="rounded-md border border-border px-1.5 py-0.5 text-[10.5px] text-foreground hover:bg-accent disabled:opacity-50"
                >
                  {variant.label || "خيار"}
                  <span className="num ms-1 text-muted-foreground">{variant.stock_quantity}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}