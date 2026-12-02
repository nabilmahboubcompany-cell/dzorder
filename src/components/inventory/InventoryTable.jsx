import { Fragment, useState } from "react";
import { ChevronDown, ChevronLeft, History } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

function StockChip({ value, threshold, untracked = false }) {
  if (untracked) {
    return (
      <span className="rounded-full bg-paper-3 px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
        بدون تتبع
      </span>
    );
  }
  const tone =
    value <= 0 ? "bg-red-50 text-red-600" : value <= threshold ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700";
  return <span className={cn("num rounded-full px-2 py-0.5 text-[11px] font-bold", tone)}>{value}</span>;
}

function StateLabel({ product, stock, threshold }) {
  if (product.track_inventory === false) return <span className="text-muted-foreground">غير متتبع</span>;
  if (product.is_active === false) return <span className="font-medium text-navy-500">متوقف</span>;
  if (stock <= 0) return <span className="font-medium text-red-600">نفد</span>;
  if (stock <= threshold) return <span className="font-medium text-amber-700">منخفض</span>;
  return <span className="text-brand-700">متوفر</span>;
}

export default function InventoryTable({ products, onAdjust, onHistory, canReadFinance = false }) {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-paper-2">
          <tr>
            <th className="px-4 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الصنف</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الرصيد</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">محجوز</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">متاح</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الحد الأدنى</th>
            {canReadFinance ? (
              <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">قيمة المخزون</th>
            ) : null}
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الحالة</th>
            <th className="px-3 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {products.map((product) => {
            const isOpen = expanded === product.id;
            return (
              <Fragment key={product.id}>
                <tr className="transition-colors hover:bg-paper-2/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {product.variants.length ? (
                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : product.id)}
                          className="text-navy-400 hover:text-navy-700"
                          aria-label="عرض الخيارات"
                        >
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                        </button>
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-navy-900">{product.name}</p>
                        <p className="text-[11px] text-navy-400">
                          {product.sku || product.category_name || "—"}
                          {product.variants.length ? ` — ${product.variants.length} خيار` : ""}
                          {canReadFinance ? ` — متوسط التكلفة ${formatMoney(product.cost_price)}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <StockChip
                      value={product.stock_quantity}
                      threshold={product.threshold}
                      untracked={product.track_inventory === false}
                    />
                  </td>
                  <td className="num px-3 py-3 text-navy-600">{product.track_inventory === false ? "—" : product.reserved}</td>
                  <td className="num px-3 py-3 font-semibold text-navy-800">
                    {product.track_inventory === false ? "—" : product.available}
                  </td>
                  <td className="num px-3 py-3 text-navy-500">{product.threshold}</td>
                  {canReadFinance ? (
                    <td className="num px-3 py-3 font-semibold text-navy-800">
                      {product.cost_price === null ? "—" : formatMoney(product.cost_price * product.stock_quantity)}
                    </td>
                  ) : null}
                  <td className="px-3 py-3 text-xs">
                    <StateLabel product={product} stock={product.stock_quantity} threshold={product.threshold} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => onHistory(product, null)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-navy-500 hover:text-navy-800"
                      >
                        <History className="h-3.5 w-3.5" /> سجل
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjust(product, null)}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        تعديل
                      </button>
                    </div>
                  </td>
                </tr>
                {isOpen
                  ? product.variants.map((variant) => (
                      <tr key={variant.id} className="bg-navy-50/40 text-xs">
                        <td className="py-2 pl-4 pr-10">
                          <span className="text-navy-700">{variant.label}</span>
                          {variant.is_active === false ? <span className="mr-2 text-navy-400">(موقوف)</span> : null}
                        </td>
                        <td className="px-3 py-2">
                          <StockChip value={variant.stock_quantity} threshold={variant.threshold} />
                        </td>
                        <td className="num px-3 py-2 text-navy-600">{variant.reserved}</td>
                        <td className="num px-3 py-2 font-semibold text-navy-800">{variant.available}</td>
                        <td className="num px-3 py-2 text-navy-500">{variant.threshold}</td>
                        {canReadFinance ? (
                          <td className="num px-3 py-2 text-navy-500">
                            {variant.value === null ? "—" : formatMoney(variant.value)}
                          </td>
                        ) : null}
                        <td className="px-3 py-2 text-navy-400">{variant.sku || "—"}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => onHistory(product, variant)}
                              className="inline-flex items-center gap-1 font-medium text-navy-500 hover:text-navy-800"
                            >
                              <History className="h-3.5 w-3.5" /> سجل
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjust(product, variant)}
                              className="font-semibold text-brand-700 hover:underline"
                            >
                              تعديل
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}