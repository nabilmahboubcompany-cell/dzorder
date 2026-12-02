import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Panel } from "@/components/dashboard/ui";
import { formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STAGES = [
  { key: "pending", label: "جديدة", hint: "بانتظار التأكيد", to: "/orders/confirm", dot: "bg-chart-3" },
  { key: "confirmed", label: "مؤكدة", hint: "جاهزة للتحضير", to: "/orders", search: { status: "confirmed" }, dot: "bg-primary" },
  { key: "inDelivery", label: "في التوصيل", hint: "عند شركة التوصيل", to: "/orders", search: { status: "in_transit" }, dot: "bg-chart-4" },
  { key: "delivered", label: "مسلّمة", hint: "مكتملة ومسددة", to: "/orders", search: { status: "delivered" }, dot: "bg-primary/50" },
  { key: "cancelled", label: "ملغاة", hint: "ملغاة أو مرتجعة", to: "/orders", search: { status: "cancelled" }, dot: "bg-destructive" },
];

/** شريط مسار الطلبات: كل مرحلة رابط مباشر إلى قائمتها. */
export default function PipelineStrip({ totals = {}, className }) {
  const total = Number(totals.orders) || 0;

  return (
    <Panel className={cn("overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div>
          <h2 className="font-display text-[15px] font-semibold leading-tight text-foreground">مسار الطلبات</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {formatNumber(total)} طلباً في الفترة المحددة، موزعة على المراحل
          </p>
        </div>
        <Link
          to="/orders"
          className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
        >
          كل الطلبات
          <ArrowLeft className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-2 divide-x divide-x-reverse divide-border sm:grid-cols-3 lg:grid-cols-5">
        {STAGES.map((stage) => {
          const count = Number(totals[stage.key]) || 0;
          const share = total ? Math.round((count / total) * 100) : 0;
          return (
            <Link
              key={stage.key}
              to={stage.to}
              search={stage.search}
              className="group flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-paper-2 sm:px-5"
            >
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                <span className={cn("h-1.5 w-1.5 rounded-full", stage.dot)} />
                {stage.label}
              </span>
              <span className="num font-display text-[22px] font-bold leading-none tracking-tight text-foreground">
                {formatNumber(count)}
              </span>
              <span className="h-1 w-full overflow-hidden rounded-full bg-paper-3">
                <span className={cn("block h-full rounded-full", stage.dot)} style={{ width: `${share}%` }} />
              </span>
              <span className="flex items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                {stage.hint}
                <span className="num shrink-0">{share}%</span>
              </span>
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}