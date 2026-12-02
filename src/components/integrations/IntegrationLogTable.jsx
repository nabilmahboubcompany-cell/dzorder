import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { listIntegrationLogs, retryIntegrationLog } from "@/lib/integration-log-fns";
import { INTEGRATION_KINDS, kindLabel, statusMeta } from "@/lib/integration-kinds";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

export default function IntegrationLogTable() {
  const queryClient = useQueryClient();
  const fetchLogs = useServerFn(listIntegrationLogs);
  const retryLog = useServerFn(retryIntegrationLog);
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["integration-log", kind, status],
    queryFn: () =>
      fetchLogs({
        data: {
          ...(kind === "all" ? {} : { kind }),
          ...(status === "all" ? {} : { status }),
          limit: 80,
        },
      }),
  });

  const retryMutation = useMutation({
    mutationFn: (id) => retryLog({ data: { id } }),
    onSuccess: (result) => {
      toast.success(result.message || "تمت إعادة المحاولة");
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
      queryClient.invalidateQueries({ queryKey: ["webhook-deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["apps"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّرت إعادة المحاولة"),
  });

  const counts = data?.counts || { success: 0, failed: 0, skipped: 0, total: 0 };
  const items = data?.items || [];

  return (
    <Panel>
      <PanelHeader
        title="سجل التكاملات الموحّد"
        description="كل محاولة من كل تكامل: النوع، النتيجة، السبب والمدة"
        action={
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> تحديث
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 border-b border-border p-4 sm:grid-cols-4 sm:px-5">
        {[
          ["الإجمالي", counts.total, "text-foreground"],
          ["نجاح", counts.success, "text-emerald-600"],
          ["فشل", counts.failed, "text-destructive"],
          ["متجاوز", counts.skipped, "text-muted-foreground"],
        ].map(([label, value, tone]) => (
          <div key={label} className="rounded-md border border-border bg-paper-2/40 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <p className={`num mt-1 text-lg font-bold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="h-8 w-[170px] text-[12px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأنواع</SelectItem>
            {INTEGRATION_KINDS.map((item) => (
              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-8 w-[150px] text-[12px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="success">نجاح</SelectItem>
            <SelectItem value="failed">فشل</SelectItem>
            <SelectItem value="skipped">متجاوز</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-14"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : !items.length ? (
        <div className="px-4 py-14 text-center text-[12.5px] text-muted-foreground">
          لا توجد محاولات مطابقة. جرّب مزامنة تطبيق أو إرسال ويبهوك تجريبي.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-right text-[12.5px]">
            <thead className="border-b border-border bg-muted/30 text-[11px] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">النوع</th>
                <th className="px-4 py-2.5 font-medium">العملية</th>
                <th className="px-4 py-2.5 font-medium">الهدف</th>
                <th className="px-4 py-2.5 font-medium">الحالة</th>
                <th className="px-4 py-2.5 font-medium">المدة</th>
                <th className="px-4 py-2.5 font-medium">الوقت</th>
                <th className="px-4 py-2.5 font-medium">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((row) => {
                const meta = statusMeta(row.status);
                return (
                  <tr key={row.id} className="align-top">
                    <td className="px-4 py-2.5 text-muted-foreground">{kindLabel(row.kind)}</td>
                    <td className="px-4 py-2.5 font-medium">{row.action}</td>
                    <td className="max-w-[180px] truncate px-4 py-2.5 text-muted-foreground" dir="auto">{row.target || "—"}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${meta.className}`}>{meta.label}</span>
                      {row.reason ? <p className="mt-1 max-w-[240px] text-[10.5px] text-muted-foreground">{row.reason}</p> : null}
                    </td>
                    <td className="num px-4 py-2.5 text-[11.5px]">{row.duration_ms}ms</td>
                    <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{dateLabel(row.created_date)}</td>
                    <td className="px-4 py-2.5">
                      {row.status === "failed" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 text-[11px]"
                          onClick={() => retryMutation.mutate(row.id)}
                          disabled={retryMutation.isPending}
                        >
                          {retryMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />}
                          إعادة
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}