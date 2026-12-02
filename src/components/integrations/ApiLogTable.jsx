import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { listApiRequestLogs } from "@/lib/api-keys-fns";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

export default function ApiLogTable() {
  const fetchLogs = useServerFn(listApiRequestLogs);
  const { data = [], isLoading } = useQuery({ queryKey: ["api-logs"], queryFn: () => fetchLogs({ data: { limit: 60 } }) });

  return (
    <Panel>
      <PanelHeader title="سجل الاستدعاءات" description="آخر 60 طلباً على واجهة API مع رمز الحالة والمدة" />
      {isLoading ? (
        <div className="grid place-items-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : !data.length ? (
        <div className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">
          لا توجد استدعاءات بعد. جرّب GET /api/v1/products بالمفتاح.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-[12px]">
            <thead className="border-b border-border bg-muted/30 text-[11px] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">الطريقة</th>
                <th className="px-4 py-2.5 font-medium">المسار</th>
                <th className="px-4 py-2.5 font-medium">المفتاح</th>
                <th className="px-4 py-2.5 font-medium">الحالة</th>
                <th className="px-4 py-2.5 font-medium">المدة</th>
                <th className="px-4 py-2.5 font-medium">الوقت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2.5 font-mono text-[11px]" dir="ltr">{row.method}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]" dir="ltr">{row.path}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{row.key_name || "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className={`num rounded px-1.5 py-0.5 text-[10.5px] ${row.status_code < 400 ? "chip-success" : "chip-danger"}`}>
                      {row.status_code}
                    </span>
                    {row.error ? <p className="mt-0.5 text-[10px] text-muted-foreground">{row.error}</p> : null}
                  </td>
                  <td className="num px-4 py-2.5 text-[11px]">{row.duration_ms}ms</td>
                  <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{dateLabel(row.created_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}