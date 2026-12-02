import { Link } from "@tanstack/react-router";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatMoney, formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Best sellers of the selected window, from aggregated order lines. */
export default function TopProductsPanel({ products = [], canReadFinance, className }) {
  const max = Math.max(
    ...products.map((product) => (canReadFinance ? Number(product.revenue) : Number(product.quantity)) || 0),
    1,
  );

  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="أفضل المنتجات"
        description="حسب الكمية المبيعة"
        action={
          <Link to="/stats" className="text-[11.5px] font-medium text-primary hover:underline">
            الإحصائيات
          </Link>
        }
      />
      {products.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          لا مبيعات في هذه الفترة.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {products.slice(0, 5).map((product, index) => {
            const base = canReadFinance ? Number(product.revenue) : Number(product.quantity);
            return (
              <div key={`${product.name}-${index}`} className="px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-md bg-paper-2 text-[11px] font-semibold text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-foreground">{product.name}</span>
                  <span className="num shrink-0 text-[12px] font-semibold text-foreground">
                    {canReadFinance ? formatMoney(product.revenue) : `${formatNumber(product.quantity)} وحدة`}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-3">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max((base / max) * 100, 4)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}