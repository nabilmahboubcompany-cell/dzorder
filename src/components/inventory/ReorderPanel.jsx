import { PackagePlus, ShoppingCart } from "lucide-react";
import { formatNumber } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

// أصناف وصلت إلى حدها الأدنى أو نفدت — جاهزة لإعادة الطلب باستلام سريع.
export default function ReorderPanel({ items = [], onReceive }) {
  return (
    <Panel className="mt-3 overflow-hidden">
      <PanelHeader
        title="يحتاج إعادة طلب"
        description={
          items.length
            ? `${formatNumber(items.length)} صنف عند الحد الأدنى أو أقل — الكمية المقترحة ضعف الحد الأدنى`
            : "كل الأصناف فوق الحد الأدنى"
        }
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
            <ShoppingCart className="h-3.5 w-3.5" /> {formatNumber(items.length)}
          </span>
        }
      />
      {items.length ? (
        <ul className="divide-y divide-border">
          {items.slice(0, 8).map((item) => (
            <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-foreground">
                  {item.product_name}
                  {item.label ? <span className="text-muted-foreground"> — {item.label}</span> : null}
                </p>
                <p className="num text-[11px] text-muted-foreground">
                  متاح {formatNumber(item.available)} — الحد {formatNumber(item.threshold)} — الرمز {item.sku || "—"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="num rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-semibold text-foreground">
                  اقتراح +{formatNumber(item.suggested)}
                </span>
                <button
                  type="button"
                  onClick={() => onReceive(item)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:underline"
                >
                  <PackagePlus className="h-3.5 w-3.5" /> استلام
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-6 text-[12.5px] text-muted-foreground">لا يوجد صنف يحتاج إعادة طلب حالياً.</p>
      )}
    </Panel>
  );
}