import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatMoney, formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Top wilayas by order count for the selected window. */
export default function WilayaChart({ rows = [], canReadFinance, className }) {
  const max = Math.max(...rows.map((row) => Number(row.orders) || 0), 1);

  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="الطلبات حسب الولاية"
        description="أعلى 8 ولايات"
        action={
          <Link to="/stats" className="text-[11.5px] font-medium text-primary hover:underline">
            التفاصيل
          </Link>
        }
      />
      {rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          لا طلبات في هذه الفترة.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {rows.map((row) => (
            <div key={row.name} className="px-4 py-2.5 sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-foreground">
                  <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <span className="truncate">{row.name}</span>
                </span>
                <span className="num shrink-0 text-[11.5px] text-muted-foreground">
                  {formatNumber(row.orders)} طلب
                  {canReadFinance ? <span className="ms-2 text-foreground">{formatMoney(row.total)}</span> : null}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-paper-3">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max((Number(row.orders) / max) * 100, 4)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}