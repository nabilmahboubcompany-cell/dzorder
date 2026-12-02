import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PosCart({
  lines = [],
  subtotal = 0,
  discount = 0,
  total = 0,
  onQty,
  onRemove,
  onDiscount,
  canSell = true,
  canDiscount = true,
}) {
  return (
    <section className="flex min-h-0 flex-col rounded-lg border border-border bg-card">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <h2 className="font-display text-[15px] font-semibold text-foreground">السلة</h2>
        </div>
        <span className="num rounded-full bg-paper-2 px-2.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">
          {lines.length}
        </span>
      </header>

      <div className="scrollbar-thin min-h-[120px] flex-1 overflow-y-auto">
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-paper-2 text-muted-foreground/60">
              <ShoppingCart className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <p className="text-[12.5px] text-muted-foreground">لم تتم إضافة منتجات بعد</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {lines.map((line) => (
              <li key={line.key} className="flex items-start gap-3 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-foreground">{line.name}</p>
                  {line.variant_label ? (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{line.variant_label}</p>
                  ) : null}
                  <p className="num mt-1 text-[11.5px] text-muted-foreground">{formatMoney(line.unit_price)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!canSell}
                    onClick={() => onQty?.(line.key, line.qty - 1)}
                    className="grid h-7 w-7 place-items-center rounded-md border border-border text-foreground disabled:opacity-40"
                    aria-label="إنقاص الكمية"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="num w-7 text-center text-[12.5px] font-semibold text-foreground">{line.qty}</span>
                  <button
                    type="button"
                    disabled={!canSell}
                    onClick={() => onQty?.(line.key, line.qty + 1)}
                    className="grid h-7 w-7 place-items-center rounded-md border border-border text-foreground disabled:opacity-40"
                    aria-label="زيادة الكمية"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="w-20 text-end">
                  <p className="num text-[12.5px] font-semibold text-foreground">
                    {formatMoney(line.unit_price * line.qty)}
                  </p>
                  <button
                    type="button"
                    disabled={!canSell}
                    onClick={() => onRemove?.(line.key)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-destructive disabled:opacity-40"
                  >
                    <Trash2 className="h-3 w-3" />
                    إلغاء
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <footer className="space-y-2 border-t border-border px-4 py-3">
        <div className="flex items-center justify-between text-[12.5px]">
          <span className="text-muted-foreground">المجموع الفرعي</span>
          <span className="num font-medium text-foreground">{formatMoney(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[12.5px]">
          <span className="text-muted-foreground">خصم</span>
          <Input
            type="number"
            min={0}
            step={50}
            value={discount || ""}
            disabled={!canDiscount || lines.length === 0}
            onChange={(event) => onDiscount?.(Math.max(0, Number(event.target.value) || 0))}
            className="num h-8 w-24 text-end"
            placeholder="0"
          />
        </div>
        <div className="flex items-center justify-between border-t border-border pt-2">
          <span className="text-[13px] font-semibold text-foreground">الإجمالي</span>
          <span className={cn("num font-display text-[17px] font-bold", total > 0 ? "text-primary" : "text-foreground")}>
            {formatMoney(total)}
          </span>
        </div>
      </footer>
    </section>
  );
}