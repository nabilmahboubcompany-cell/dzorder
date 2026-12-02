import { Link } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { formatDateTime, formatNumber } from "@/lib/constants";
import { EmptyState } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const STATUS = {
  draft: { label: "قيد العدّ", tone: "bg-amber-50 text-amber-700" },
  completed: { label: "مكتملة", tone: "bg-brand-50 text-brand-700" },
  cancelled: { label: "ملغاة", tone: "bg-paper-3 text-muted-foreground" },
};

export default function StockCountList({ sessions }) {
  if (!sessions.length) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="لا توجد جلسات جرد"
        description="ابدأ جلسة جرد لعدّ الأصناف فعلياً وتسوية الفروق بنقرة واحدة."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-paper-2">
          <tr>
            <th className="px-4 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">المرجع</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الحالة</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الأصناف</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">تم عدّها</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">فروق</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">بدأها</th>
            <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">التاريخ</th>
            <th className="px-3 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sessions.map((session) => {
            const meta = STATUS[session.status] || STATUS.draft;
            return (
              <tr key={session.id} className="transition-colors hover:bg-paper-2/70">
                <td className="px-4 py-3 font-medium text-foreground">{session.reference}</td>
                <td className="px-3 py-3">
                  <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", meta.tone)}>
                    {meta.label}
                  </span>
                </td>
                <td className="num px-3 py-3 text-muted-foreground">{formatNumber(session.lines_total)}</td>
                <td className="num px-3 py-3 text-muted-foreground">
                  {formatNumber(session.counted_total)} / {formatNumber(session.lines_total)}
                </td>
                <td className={cn("num px-3 py-3 font-semibold", session.diff_total ? "text-amber-700" : "text-muted-foreground")}>
                  {formatNumber(session.diff_total)}
                </td>
                <td className="px-3 py-3 text-[12px] text-muted-foreground">{session.started_by_name || "—"}</td>
                <td className="px-3 py-3 text-[11.5px] text-muted-foreground">{formatDateTime(session.created_date)}</td>
                <td className="px-3 py-3 text-left">
                  <Link
                    to="/inventory/counts/$countId"
                    params={{ countId: session.id }}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    {session.status === "draft" ? "متابعة العدّ" : "عرض"}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}