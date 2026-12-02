import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, ScrollText } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { formatDate, formatDateTime } from "@/lib/constants";
import { AdminEmpty, AdminPageHeader, Chip, Panel, TableSkeleton } from "@/components/admin/kit";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/admin/logs")({
  component: AdminLogsPage,
});

const ACTION_LABELS = {
  "store.suspend": "تعليق متجر",
  "store.reactivate": "إعادة تفعيل متجر",
  "payment.approve": "قبول دفعة",
  "payment.reject": "رفض دفعة",
  "settings.update": "تحديث الإعدادات",
};

const actionTone = (action) => {
  if (!action) return "neutral";
  if (action.startsWith("payment.approve")) return "emerald";
  if (action.startsWith("payment.reject") || action.startsWith("store.suspend")) return "danger";
  if (action.startsWith("store.reactivate")) return "emerald";
  if (action.startsWith("settings")) return "info";
  return "neutral";
};

const dayKey = (value) => new Date(value).toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });

function AdminLogsPage() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["admin-logs"],
    queryFn: async () => (await base44.entities.PlatformAuditLog.list({ sort: "-created_date", limit: 200 })).items ?? [],
  });

  const actions = useMemo(() => [...new Set(logs.map((log) => log.action).filter(Boolean))], [logs]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (action !== "all" && log.action !== action) return false;
      if (!term) return true;
      return `${log.actor_email} ${log.actor_name} ${log.action} ${log.target_name} ${log.details}`.toLowerCase().includes(term);
    });
  }, [logs, search, action]);

  const groups = useMemo(() => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });
    const map = new Map();
    visible.forEach((log) => {
      const key = dayKey(log.created_date);
      const label = key === today ? "اليوم" : key === yesterday ? "أمس" : formatDate(log.created_date);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(log);
    });
    return [...map.entries()];
  }, [visible]);

  return (
    <div>
      <AdminPageHeader
        title="سجل العمليات"
        description="كل إجراء إداري مسجّل مع منفّذه ووقته."
        badge={<Chip tone="neutral" dot={false}>{logs.length} عملية</Chip>}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث بالمنفّذ أو الهدف…"
            className="h-10 pe-9"
          />
        </div>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-10 w-52">
            <SelectValue placeholder="كل العمليات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل العمليات</SelectItem>
            {actions.map((item) => (
              <SelectItem key={item} value={item}>
                {ACTION_LABELS[item] || item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ms-auto text-[12px] text-muted-foreground">
          <span className="num font-semibold text-foreground">{visible.length}</span> عملية
        </span>
      </div>

      <Panel className="overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={7} />
        ) : visible.length === 0 ? (
          <AdminEmpty
            icon={ScrollText}
            title="لا عمليات مطابقة"
            description={logs.length ? "جرّب مسح البحث أو تغيير نوع العملية." : "ستظهر هنا كل إجراءات الإدارة."}
          />
        ) : (
          groups.map(([label, rows]) => (
            <div key={label}>
              <div className="sticky top-16 z-10 border-y border-border bg-muted/60 px-4 py-1.5 text-[11px] font-semibold text-muted-foreground first:border-t-0">
                {label}
              </div>
              <div className="divide-y divide-border">
                {rows.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 px-4 py-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground">
                      {(log.actor_name || log.actor_email || "?").slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip tone={actionTone(log.action)}>{ACTION_LABELS[log.action] || log.action}</Chip>
                        {log.target_name ? (
                          <span className="truncate text-[12.5px] font-semibold text-foreground">{log.target_name}</span>
                        ) : null}
                        {log.target_type ? (
                          <span className="text-[11px] text-muted-foreground" dir="ltr">{log.target_type}</span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[11.5px] text-muted-foreground">
                        {log.actor_name || log.actor_email}
                        {log.details ? <span className="text-muted-foreground"> — {log.details}</span> : null}
                      </p>
                    </div>
                    <span className="num shrink-0 text-[10.5px] text-muted-foreground">{formatDateTime(log.created_date)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}