import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { formatMoney, formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

const HEAD = "px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground";

function Delta({ current, previous, suffix = "" }) {
  if (previous == null || current == null) return <span className="text-[11px] text-muted-foreground">—</span>;
  const diff = current - previous;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-0.5 text-[10.5px]",
        diff > 0 ? "text-emerald-600" : diff < 0 ? "text-red-600" : "text-muted-foreground",
      )}
    >
      <Icon className="h-3 w-3" />
      {formatNumber(Math.abs(diff))}
      {suffix}
    </span>
  );
}

const rate = (value) => (value == null ? "—" : `${value}%`);
const minutes = (value) => (value == null ? "—" : `${formatNumber(value)} د`);

export default function ConfirmerTable({ rows, canReadFinance }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead className="border-b border-border bg-paper-2">
            <tr>
              <th className={HEAD}>المؤكد</th>
              <th className={HEAD}>الطلبات</th>
              <th className={HEAD}>المحاولات</th>
              <th className={HEAD}>مؤكدة</th>
              <th className={HEAD}>مرفوضة</th>
              <th className={HEAD}>نسبة التأكيد</th>
              <th className={HEAD}>متوسط المعالجة</th>
              <th className={HEAD}>مسلّمة</th>
              <th className={HEAD}>الربحية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                  لا يوجد أعضاء فريق بصلاحية تأكيد الطلبات بعد.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-paper-2/60">
                  <td className="px-3 py-2.5">
                    <p className="font-semibold text-foreground">{row.name}</p>
                    {row.email ? (
                      <p className="text-[10.5px] text-muted-foreground" dir="ltr">
                        {row.email}
                      </p>
                    ) : null}
                  </td>
                  <td className="num px-3 py-2.5">{formatNumber(row.assigned)}</td>
                  <td className="num px-3 py-2.5">{formatNumber(row.attempts)}</td>
                  <td className="num px-3 py-2.5 font-semibold text-brand-700">{formatNumber(row.confirmed)}</td>
                  <td className="num px-3 py-2.5 text-red-600">{formatNumber(row.rejected + row.no_answer)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="num font-semibold text-foreground">{rate(row.confirmation_rate)}</span>
                      <Delta current={row.confirmation_rate} previous={row.previous?.confirmation_rate} suffix="%" />
                    </div>
                  </td>
                  <td className="num px-3 py-2.5">{minutes(row.avg_minutes)}</td>
                  <td className="num px-3 py-2.5">{formatNumber(row.delivered)}</td>
                  <td className="px-3 py-2.5">
                    <p className="num font-semibold text-foreground">
                      {canReadFinance ? formatMoney(row.profit) : "غير متاح"}
                    </p>
                    {canReadFinance ? <Delta current={row.profit} previous={row.previous?.profit} /> : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}