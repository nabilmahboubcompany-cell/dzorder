import { Plus, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/constants";

// تسعير متدرج بالكمية: يظهر جدولاً في صفحة المنتج ويُطبَّق تلقائياً في السلة.
export default function QuantityTiersEditor({ tiers = [], setTiers, basePrice = 0 }) {
  const patch = (index, key, value) =>
    setTiers((prev) => prev.map((tier, i) => (i === index ? { ...tier, [key]: value } : tier)));

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 font-display text-[14.5px] font-semibold text-foreground">
            <Ticket className="h-4 w-4 text-primary" /> العروض والتسعير بالكمية
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            من 2، من 5… يظهر جدولاً في صفحة المنتج ويُطبّق السعر الأدنى في السلة.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1 text-[11.5px]"
          onClick={() => setTiers((prev) => [...prev, { min_quantity: 2, price: "", label: "" }])}
        >
          <Plus className="h-3.5 w-3.5" /> شريحة
        </Button>
      </div>

      {tiers.length === 0 ? (
        <p className="mt-3 rounded-md border border-dashed border-line-strong px-3 py-4 text-center text-[11.5px] text-muted-foreground">
          لا شرائح بعد. مثال: من 2 = 2,400 دج، من 5 = 2,200 دج.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {tiers.map((tier, index) => {
            const price = Number(tier.price) || 0;
            const saving = basePrice > 0 && price > 0 && price < basePrice ? Math.round((1 - price / basePrice) * 100) : 0;
            return (
              <div key={index} className="grid grid-cols-[0.7fr_1fr_1.2fr_auto] items-center gap-2">
                <Input
                  type="number"
                  min="2"
                  value={tier.min_quantity ?? ""}
                  onChange={(event) => patch(index, "min_quantity", event.target.value)}
                  placeholder="من"
                />
                <Input
                  type="number"
                  min="0"
                  value={tier.price ?? ""}
                  onChange={(event) => patch(index, "price", event.target.value)}
                  placeholder="السعر"
                />
                <Input
                  value={tier.label || ""}
                  onChange={(event) => patch(index, "label", event.target.value)}
                  placeholder="وسم (اختياري)"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 text-destructive"
                  onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
                  aria-label="حذف الشريحة"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
                {saving > 0 ? (
                  <p className="num col-span-3 text-[10.5px] text-emerald-600">
                    توفير {saving}% عن السعر الأساسي ({formatMoney(price)} للقطعة)
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}