import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Loader2, UsersRound } from "lucide-react";
import { getConfirmerPerformance } from "@/lib/order-ops-fns";
import { formatMoney, formatNumber } from "@/lib/constants";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import ConfirmerTable from "@/components/team/ConfirmerTable";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/team/performance")({
  component: ConfirmerPerformancePage,
});

const RANGES = [
  { value: 7, label: "7 أيام" },
  { value: 30, label: "30 يوماً" },
  { value: 90, label: "90 يوماً" },
];

function ConfirmerPerformancePage() {
  const [days, setDays] = useState(30);

  const { data, isLoading } = useQuery({
    queryKey: ["confirmer-performance", days],
    queryFn: () => getConfirmerPerformance({ data: { days } }),
  });

  const totals = data?.totals;
  const previous = data?.previous;

  return (
    <div>
      <PageHeader
        title="أداء المؤكدين"
        description="المحاولات ونسبة التأكيد ومتوسط زمن المعالجة والربحية لكل مؤكد، مقارنة بالفترة السابقة"
        action={
          <>
            <div className="flex gap-1">
              {RANGES.map((range) => (
                <Button
                  key={range.value}
                  size="sm"
                  variant={days === range.value ? "default" : "outline"}
                  className={cn("h-9", days !== range.value && "border-border")}
                  onClick={() => setDays(range.value)}
                >
                  {range.label}
                </Button>
              ))}
            </div>
            <Link to="/team">
              <Button variant="outline" className="gap-2">
                <UsersRound className="h-4 w-4" /> الفريق
              </Button>
            </Link>
          </>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !totals ? (
        <EmptyState icon={BarChart3} title="لا بيانات بعد" description="ابدأ بتأكيد الطلبات ليظهر أداء الفريق هنا." />
      ) : (
        <>
          <KpiRow
            items={[
              { label: "مؤكدة", value: formatNumber(totals.confirmed), hint: `سابقاً ${formatNumber(previous?.confirmed ?? 0)}` },
              {
                label: "نسبة التأكيد",
                value: totals.confirmation_rate == null ? "—" : `${totals.confirmation_rate}%`,
                hint: previous?.confirmation_rate == null ? "لا قرارات سابقة" : `سابقاً ${previous.confirmation_rate}%`,
              },
              {
                label: "متوسط المعالجة",
                value: totals.avg_minutes == null ? "—" : `${formatNumber(totals.avg_minutes)} د`,
                hint: "من الإنشاء إلى التأكيد",
              },
              {
                label: "ربحية المسلّمة",
                value: data?.can_read_finance ? formatMoney(totals.profit) : "غير متاح",
                hint: data?.can_read_finance ? `سابقاً ${formatMoney(previous?.profit ?? 0)}` : "صلاحية مالية مطلوبة",
              },
            ]}
          />

          <div className="mt-4">
            <ConfirmerTable rows={data?.rows ?? []} canReadFinance={!!data?.can_read_finance} />
          </div>

          <p className="mt-2 text-[11px] text-muted-foreground">
            الطلبات المرفوضة تشمل «بلا جواب» في عمود مستقل. الربحية = إجمالي الطلبات المسلّمة ناقص تكلفتها، وتظهر لمن يملك
            صلاحية المالية فقط.
          </p>
        </>
      )}
    </div>
  );
}