import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, CheckCircle2, Clock3, Loader2, RefreshCw, Webhook, XCircle } from "lucide-react";
import { toast } from "sonner";
import { getWebhookDeliveries, processWebhookQueue, retryWebhookDelivery } from "@/lib/webhook-fns";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const STATUS = {
  pending: { label: "في الانتظار", icon: Clock3, className: "chip-neutral" },
  retrying: { label: "إعادة المحاولة", icon: RefreshCw, className: "chip-warning" },
  delivered: { label: "تم التسليم", icon: CheckCircle2, className: "chip-success" },
  failed: { label: "فشل نهائي", icon: XCircle, className: "chip-danger" },
};

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
};

export default function WebhookDeliveries() {
  const queryClient = useQueryClient();
  const fetchDeliveries = useServerFn(getWebhookDeliveries);
  const retryDelivery = useServerFn(retryWebhookDelivery);
  const processQueue = useServerFn(processWebhookQueue);

  const { data = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["webhook-deliveries"],
    queryFn: () => fetchDeliveries({ data: { limit: 100 } }),
    refetchInterval: 30000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["webhook-deliveries"] });
    queryClient.invalidateQueries({ queryKey: ["integration-log"] });
  };

  const retryMutation = useMutation({
    mutationFn: (id) => retryDelivery({ data: { id } }),
    onSuccess: (result) => {
      toast.success(result.status === "delivered" ? "تم إرسال الحدث بنجاح" : "تمت المحاولة وتحديث الحالة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذرت إعادة المحاولة"),
  });

  const processMutation = useMutation({
    mutationFn: () => processQueue({ data: { limit: 25 } }),
    onSuccess: (result) => {
      toast.success(`تمت معالجة ${result.processed} عملية مستحقة`);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذرت معالجة الطابور"),
  });

  const counts = data.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const hasDue = data.some((item) => ["pending", "retrying"].includes(item.status));

  return (
    <Panel>
      <PanelHeader
        title="سجل آخر 100 تسليم"
        description="كل محاولة بحالتها وزمنها — يمكن إعادة أي تسليم لم ينجح"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> تحديث
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => processMutation.mutate()} disabled={processMutation.isPending || !hasDue}>
              {processMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Webhook className="h-3.5 w-3.5" />}
              معالجة المستحق
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 border-b border-border p-4 sm:grid-cols-4 sm:px-5">
        {[
          ["الإجمالي", data.length, Webhook],
          ["تم التسليم", counts.delivered || 0, CheckCircle2],
          ["قيد المحاولة", (counts.pending || 0) + (counts.retrying || 0), Clock3],
          ["فشل نهائي", counts.failed || 0, AlertCircle],
        ].map(([label, value, Icon]) => (
          <div key={label} className="rounded-md border border-border bg-paper-2/40 px-3 py-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">{label}</p>
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <p className="num mt-1 text-lg font-bold">{value}</p>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : !data.length ? (
        <div className="grid place-items-center px-4 py-16 text-center">
          <Webhook className="h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-[13px] font-semibold">لا توجد أحداث بعد</p>
          <p className="mt-1 text-[12px] text-muted-foreground">أرسل ويبهوكاً تجريبياً من الإعداد أعلى الصفحة ليظهر هنا.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-right text-[12.5px]">
            <thead className="border-b border-border bg-muted/30 text-[11px] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">الحدث</th>
                <th className="px-4 py-2.5 font-medium">الوجهة</th>
                <th className="px-4 py-2.5 font-medium">الحالة</th>
                <th className="px-4 py-2.5 font-medium">المحاولات</th>
                <th className="px-4 py-2.5 font-medium">آخر محاولة</th>
                <th className="px-4 py-2.5 font-medium">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((item) => {
                const meta = STATUS[item.status] || STATUS.pending;
                const Icon = meta.icon;
                return (
                  <tr key={item.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.event}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">{dateLabel(item.created_date)}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground" dir="ltr">{item.endpoint_host || "وجهة غير صالحة"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.className}`}>
                        <Icon className="h-3 w-3" />{meta.label}
                      </span>
                      {item.last_error ? <p className="mt-1 max-w-[200px] text-[10.5px] text-destructive">{item.last_error}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="num text-[11px]">{item.attempt_count} / {item.max_attempts}</p>
                      {item.attempts?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.attempts.map((attempt, index) => (
                            <span
                              key={`${attempt.at}-${index}`}
                              title={`${dateLabel(attempt.at)} · ${attempt.error || "OK"} · ${attempt.duration_ms || 0}ms`}
                              className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] ${
                                attempt.status === "delivered" ? "chip-success" : "chip-danger"
                              }`}
                            >
                              {attempt.http || "ERR"}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[11.5px]">{dateLabel(item.last_attempt_at)}</p>
                      <p className="num mt-0.5 text-[10.5px] text-muted-foreground">
                        HTTP {item.last_http_status || "—"} · {item.duration_ms || 0}ms
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {item.status !== "delivered" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1.5 text-[11px]"
                          onClick={() => retryMutation.mutate(item.id)}
                          disabled={retryMutation.isPending}
                        >
                          {retryMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                          إعادة
                        </Button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{dateLabel(item.delivered_at)}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="border-t border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:px-5">
        إعادة المحاولة التلقائية: بعد دقيقة، 5 دقائق، 30 دقيقة، ساعتان، ثم 6 ساعات. أخطاء 4xx الدائمة لا تُعاد تلقائياً.
      </p>
    </Panel>
  );
}