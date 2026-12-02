import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ClipboardList, Loader2 } from "lucide-react";
import { getStockCount } from "@/lib/stock-count-fns";
import { formatDateTime } from "@/lib/constants";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard/ui";
import StockCountSheet from "@/components/inventory/StockCountSheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/inventory/counts/$countId")({
  component: StockCountDetailPage,
});

const STATUS = {
  draft: { label: "قيد العدّ", tone: "bg-amber-50 text-amber-700" },
  completed: { label: "مكتملة ومسوّاة", tone: "bg-brand-50 text-brand-700" },
  cancelled: { label: "ملغاة", tone: "bg-paper-3 text-muted-foreground" },
};

function StockCountDetailPage() {
  const { countId } = useParams({ from: "/_authed/_app/inventory/counts/$countId" });
  const { data, isLoading } = useQuery({
    queryKey: ["stock-count", countId],
    queryFn: () => getStockCount({ data: { id: countId } }),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState icon={ClipboardList} title="جلسة الجرد غير موجودة" description="ربما حُذفت أو تخص متجراً آخر." />;
  }

  const meta = STATUS[data.status] || STATUS.draft;

  return (
    <div>
      <PageHeader
        title={`جلسة ${data.reference}`}
        description={`بدأها ${data.started_by_name || "—"} في ${formatDateTime(data.created_date)}${
          data.completed_at ? ` — أُغلقت في ${formatDateTime(data.completed_at)}` : ""
        }`}
        action={
          <Button variant="outline" asChild className="h-10 gap-2 text-[12.5px]">
            <Link to="/inventory/counts">
              <ArrowRight className="h-4 w-4" /> كل الجلسات
            </Link>
          </Button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
        <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", meta.tone)}>{meta.label}</span>
        {data.note ? <span>— {data.note}</span> : null}
      </div>

      <Panel className="overflow-hidden">
        <StockCountSheet session={data} canWrite />
      </Panel>
    </div>
  );
}