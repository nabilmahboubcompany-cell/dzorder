import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { listAppLogs } from "@/lib/apps-fns";
import { statusMeta } from "@/lib/integration-kinds";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

export default function AppSyncLog({ appKey }) {
  const fetchLogs = useServerFn(listAppLogs);
  const { data = [], isLoading } = useQuery({
    queryKey: ["app-logs", appKey],
    queryFn: () => fetchLogs({ data: { app_key: appKey, limit: 6 } }),
  });

  if (isLoading) {
    return <div className="grid place-items-center py-3"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;
  }
  if (!data.length) {
    return <p className="py-2 text-[11px] text-muted-foreground">لا يوجد سجل مزامنة بعد.</p>;
  }

  return (
    <ul className="space-y-1.5 py-2">
      {data.map((row) => {
        const meta = statusMeta(row.status);
        return (
          <li key={row.id} className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`rounded px-1.5 py-0.5 text-[10px] ${meta.className}`}>{meta.label}</span>
            <span className="font-medium">{row.action}</span>
            <span className="text-muted-foreground">{row.reason || "—"}</span>
            <span className="num text-muted-foreground">{row.duration_ms}ms</span>
            <span className="text-muted-foreground">{dateLabel(row.created_date)}</span>
          </li>
        );
      })}
    </ul>
  );
}