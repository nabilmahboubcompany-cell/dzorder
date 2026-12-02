import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Loader2, Play, Webhook, Zap } from "lucide-react";
import { toast } from "sonner";
import { getAutomationRunner, runAutomationNow } from "@/lib/automation-fns";
import { formatDateTime } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STATUS = {
  success: { label: "ناجح", tone: "bg-[#ddf3e7] text-[#17804d]", icon: CheckCircle2 },
  partial: { label: "جزئي", tone: "bg-[#fbf0d9] text-[#8a5a14]", icon: AlertTriangle },
  error: { label: "خطأ", tone: "bg-[#fbe4df] text-[#b23a28]", icon: AlertTriangle },
};

export default function AutomationRunner() {
  const queryClient = useQueryClient();
  const fetchRunner = useServerFn(getAutomationRunner);
  const runNow = useServerFn(runAutomationNow);

  const { data, isLoading } = useQuery({ queryKey: ["automation-runner"], queryFn: () => fetchRunner() });

  const runMutation = useMutation({
    mutationFn: () => runNow(),
    onSuccess: (result) => {
      const parts = [`${result.dispatched} أُرسلت`];
      if (result.queued) parts.push(`${result.queued} جُهّزت`);
      if (result.ready) parts.push(`${result.ready} جاهزة للإرسال`);
      toast.success(`تم التشغيل — ${parts.join(" · ")}`);
      queryClient.invalidateQueries({ queryKey: ["automation-runner"] });
      queryClient.invalidateQueries({ queryKey: ["automation-rules"] });
      queryClient.invalidateQueries({ queryKey: ["automation-log"] });
      queryClient.invalidateQueries({ queryKey: ["marketing-overview"] });
    },
    onError: (error) => toast.error(error?.message || "تعذر تشغيل المنفّذ"),
  });

  const runs = data?.runs || [];
  const lastRun = runs[0];

  return (
    <Panel>
      <PanelHeader
        title="منفّذ الأتمتة"
        description="يجهّز الرسائل الفائتة ويرسل المستحق: تلقائياً عبر سير العمل المجدول، أو الآن يدوياً"
        action={
          <Button
            size="sm"
            className="h-9 gap-1.5 rounded-md bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending}
          >
            {runMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            تشغيل الآن
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-md border border-border bg-paper-2 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">مستحقة الآن</p>
              <p className="num mt-1 text-[17px] font-semibold text-foreground">{data?.due ?? 0}</p>
            </div>
            <div className="rounded-md border border-border bg-paper-2 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">مجدولة لاحقاً</p>
              <p className="num mt-1 text-[17px] font-semibold text-foreground">{data?.later ?? 0}</p>
            </div>
            <div className="rounded-md border border-border bg-paper-2 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">قواعد نشطة</p>
              <p className="num mt-1 text-[17px] font-semibold text-foreground">{data?.activeRules ?? 0}</p>
            </div>
          </div>

          <div
            className={cn(
              "flex items-start gap-2 rounded-md border px-3 py-2.5 text-[11.5px] leading-relaxed",
              data?.hasWebhook
                ? "border-primary/25 bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {data?.hasWebhook ? <Webhook className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            <span>
              {data?.hasWebhook
                ? "الإرسال التلقائي مفعّل: كل رسالة مستحقة تُسلَّم إلى Webhook متجرك مع إعادة محاولة عند الفشل."
                : "بدون Webhook: المنفّذ يجهّز الرسائل المستحقة وتظهر في صندوق الإرسال لترسلها بضغطة. أضف Webhook من صفحة التكاملات لتفعيل الإرسال التلقائي."}
            </span>
          </div>

          {runs.length ? (
            <div className="overflow-x-auto rounded-md border border-border">
              <div className="grid min-w-[440px] grid-cols-[1fr_70px_70px_70px_70px_76px] gap-2 border-b border-border bg-paper-2 px-3 py-2 text-[10.5px] font-medium text-muted-foreground">
                <span>آخر تشغيل</span>
                <span>جُهّزت</span>
                <span>أُرسلت</span>
                <span>جاهزة</span>
                <span>تخطّي</span>
                <span className="text-end">الحالة</span>
              </div>
              {runs.slice(0, 6).map((run) => {
                const status = STATUS[run.status] || STATUS.success;
                return (
                  <div
                    key={run.id}
                    className="grid grid-cols-[1fr_70px_70px_70px_70px_76px] items-center gap-2 border-b border-border px-3 py-2 text-[11.5px] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-foreground">{formatDateTime(run.started_at)}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {run.source === "manual" ? "يدوي" : "مجدول"}
                        {run.error ? ` · ${run.error.slice(0, 40)}` : run.description ? ` · ${run.description}` : ""}
                      </p>
                    </div>
                    <span className="num text-muted-foreground">{run.queued}</span>
                    <span className="num text-muted-foreground">{run.dispatched}</span>
                    <span className="num text-muted-foreground">{run.ready}</span>
                    <span className="num text-muted-foreground">{run.skipped}</span>
                    <span className="flex justify-end">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", status.tone)}>{status.label}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-line-strong px-3 py-4 text-center text-[11.5px] text-muted-foreground">
              لم يُشغَّل المنفّذ بعد — اضغط «تشغيل الآن» للتجربة.
            </p>
          )}

          {lastRun?.deferred ? (
            <p className="text-[11px] text-muted-foreground">
              {lastRun.deferred} رسالة لم تُسلَّم بعد إلى Webhook وستُعاد المحاولة في التشغيل القادم.
            </p>
          ) : null}
        </div>
      )}
    </Panel>
  );
}