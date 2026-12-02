import { Link } from "@tanstack/react-router";
import { Boxes, PackageX } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

/** Products that need restocking, straight from the low-stock query. */
export default function LowStockPanel({ products = [], className }) {
  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="مخزون منخفض"
        description="منتجات تحتاج تعبئة"
        action={
          <Link to="/inventory" className="text-[12px] font-medium text-primary hover:underline">
            المخزون
          </Link>
        }
      />
      {products.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-10 text-center">
          <Boxes className="h-6 w-6 text-primary" strokeWidth={1.6} />
          <p className="text-[12.5px] text-muted-foreground">كل المنتجات ضمن الحد الآمن.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {products.slice(0, 6).map((product) => {
            const empty = Number(product.stock_quantity) <= 0;
            return (
              <Link
                key={product.id}
                to="/products/$productId"
                params={{ productId: product.id }}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-paper-2 sm:px-5"
              >
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-9 w-9 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-paper-2 text-muted-foreground">
                    {empty ? <PackageX className="h-4 w-4" strokeWidth={1.5} /> : <Boxes className="h-4 w-4" strokeWidth={1.5} />}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{product.name}</span>
                <span className={cn("num rounded-full px-2 py-0.5 text-[11px] font-semibold", empty ? "chip-danger" : "chip-warning")}>
                  {product.stock_quantity}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </Panel>
  );
}