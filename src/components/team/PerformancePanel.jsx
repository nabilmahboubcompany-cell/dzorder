import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, UserRoundX } from "lucide-react";
import { getTeamPerformance } from "@/lib/team-fns";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatMoney } from "@/lib/constants";

function Rate({ value }) {
  if (value === null) return <span className="text-[11.5px] text-muted-foreground">—</span>;
  const tone = value >= 70 ? "bg-emerald-500" : value >= 40 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-paper-3">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
      <span className="num text-[11.5px] font-semibold text-foreground">{value}%</span>
    </div>
  );
}

export function PerformancePanel() {
  const fetchPerformance = useServerFn(getTeamPerformance);
  const { data, isLoading } = useQuery({
    queryKey: ["team-performance"],
    queryFn: () => fetchPerformance(),
  });

  return (
    <Panel>
      <PanelHeader
        title="أداء الفريق"
        description="الطلبات المسندة لكل عضو، ونسبة التأكيد الناجح"
        action={
          data?.unassigned ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
              <UserRoundX className="h-3 w-3" /> {data.unassigned} غير مُسند
            </span>
          ) : null
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : !data?.rows?.length ? (
        <p className="px-4 py-6 text-[12.5px] text-muted-foreground sm:px-5">
          لا يوجد عضو فريق نشط بعد. عند إضافة أعضاء سيتم توزيع الطلبات الجديدة عليهم تلقائياً.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead className="bg-paper-2 text-[11px] text-muted-foreground">
              <tr>
                <th className="px-4 py-2 text-right font-medium sm:px-5">العضو</th>
                <th className="px-3 py-2 text-right font-medium">مُسندة</th>
                <th className="px-3 py-2 text-right font-medium">مفتوحة</th>
                <th className="px-3 py-2 text-right font-medium">ملغاة/مرتجعة</th>
                <th className="px-3 py-2 text-right font-medium">قيمة المُسلّم</th>
                <th className="px-4 py-2 text-right font-medium sm:px-5">نجاح التأكيد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rows.map((row) => (
                <tr key={row.id} className="hover:bg-paper-2/60">
                  <td className="px-4 py-2.5 sm:px-5">
                    <p className="font-medium text-foreground">{row.name}</p>
                    <p className="text-[10.5px] text-muted-foreground" dir="ltr">{row.email}</p>
                  </td>
                  <td className="num px-3 py-2.5 font-semibold text-foreground">{row.assigned}</td>
                  <td className="num px-3 py-2.5 text-muted-foreground">{row.open}</td>
                  <td className="num px-3 py-2.5 text-red-600">{row.failed}</td>
                  <td className="num px-3 py-2.5 text-foreground">{formatMoney(row.delivered_value)}</td>
                  <td className="px-4 py-2.5 sm:px-5"><Rate value={row.success_rate} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-paper-2 text-[11.5px] font-semibold text-foreground">
              <tr>
                <td className="px-4 py-2 sm:px-5">المجموع</td>
                <td className="num px-3 py-2">{data.totals.assigned}</td>
                <td className="px-3 py-2">—</td>
                <td className="num px-3 py-2">{data.totals.failed}</td>
                <td className="num px-3 py-2">{formatMoney(data.totals.delivered_value)}</td>
                <td className="px-4 py-2 sm:px-5">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Panel>
  );
}