import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, TrendingDown } from "lucide-react";
import { getCancellationReport } from "@/lib/store-settings-fns";
import { formatMoney, formatNumber } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

export default function CancellationCostPanel({ storeId }) {
  const fetchReport = useServerFn(getCancellationReport);
  const { data, isLoading } = useQuery({
    queryKey: ["cancellation-report", storeId],
    enabled: !!storeId,
    queryFn: () => fetchReport({ data: {} }),
  });

  const reasons = data?.reasons ?? [];
  const max = Math.max(1, ...reasons.map((row) => row.lost));

  return (
    <Panel>
      <PanelHeader
        title="ما يكلّفك أكثر"
        description="أسباب الإلغاء في آخر 90 يومًا حسب القيمة المفقودة"
        action={
          <span className="grid h-8 w-8 place-items-center rounded-md bg-paper-2 text-muted-foreground">
            <TrendingDown className="h-4 w-4" strokeWidth={1.75} />
          </span>
        }
      />
      <div className="p-4 sm:p-5">
        {isLoading ? (
          <div className="grid place-items-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : reasons.length === 0 ? (
          <p className="text-[12.5px] text-muted-foreground">
            لا توجد حالات إلغاء مسجّلة بأسباب بعد. عند إلغاء طلب اختر السبب من صفحة الطلب ليظهر التقرير هنا.
          </p>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between text-[12px] text-muted-foreground">
              <span>
                <span className="num font-semibold text-foreground">{formatNumber(data.total)}</span> طلب ملغى
              </span>
              <span>
                إجمالي مفقود: <span className="num font-semibold text-destructive">{formatMoney(data.total_lost)}</span>
              </span>
            </div>
            <div className="space-y-2.5">
              {reasons.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="min-w-0 truncate text-foreground">{row.label}</span>
                    <span className="num shrink-0 text-muted-foreground">
                      {formatNumber(row.count)} · {formatMoney(row.lost)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-paper-3">
                    <div className="h-full rounded-full bg-destructive/70" style={{ width: `${Math.round((row.lost / max) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}