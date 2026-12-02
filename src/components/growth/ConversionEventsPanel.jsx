import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, Send, Zap } from "lucide-react";
import { toast } from "sonner";
import { listAdAccounts } from "@/lib/ad-account-fns";
import { testConversionEvent } from "@/lib/pixel-fns";
import { downloadCsv, formatDateTime, formatMoney } from "@/lib/constants";
import { EmptyState, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

const STATUS = {
  sent: { label: "أُرسل", tone: "chip-success" },
  failed: { label: "فشل", tone: "chip-danger" },
  skipped: { label: "تم تجاهله", tone: "chip-neutral" },
};

export default function ConversionEventsPanel() {
  const accountsFn = useServerFn(listAdAccounts);
  const { data, isLoading } = useQuery({ queryKey: ["ad-accounts"], queryFn: () => accountsFn() });
  const events = data?.events || [];
  const capiAccounts = (data?.accounts || []).filter((account) => account.capi_enabled);

  const testFn = useServerFn(testConversionEvent);
  const [testResult, setTestResult] = useState(null);
  const test = useMutation({
    mutationFn: () => testFn(),
    onSuccess: (result) => {
      setTestResult(result);
      if (result.ok) toast.success("تم إرسال الحدث التجريبي");
      else toast.error(result.error || "لم يُرسل الحدث التجريبي");
    },
    onError: (error) => toast.error(error?.message || "تعذر إرسال الحدث التجريبي"),
  });

  return (
    <Panel>
      <PanelHeader
        title="أحداث التحويل (CAPI)"
        description="يُرسل حدث الشراء مرة واحدة عند تأكيد الطلب، وليس عند إنشائه"
        action={
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-[12px]"
              onClick={() => test.mutate()}
              disabled={test.isPending || !capiAccounts.length}
            >
              {test.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              اختبر الحدث
            </Button>
            {events.length ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() =>
                  downloadCsv(
                    "conversion-events.csv",
                    events.map((event) => [event.sent_at, event.platform, event.event_name, event.order_number, event.value, STATUS[event.status]?.label || event.status, event.error]),
                    ["الوقت", "المنصة", "الحدث", "الطلب", "القيمة", "الحالة", "الخطأ"],
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            ) : null}
          </div>
        }
      />

      {testResult ? (
        <div className="border-b border-border bg-paper-2 px-4 py-3 sm:px-5">
          <p className="text-[12px] font-semibold text-foreground">نتيجة الحدث التجريبي</p>
          {testResult.error && !testResult.results?.length ? (
            <p className="mt-1 text-[11.5px] text-destructive">{testResult.error}</p>
          ) : (
            <ul className="mt-1.5 space-y-1">
              {(testResult.results || []).map((row) => (
                <li key={`${row.platform}-${row.account}`} className="flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="font-medium text-foreground">
                    {row.platform} · {row.account}
                  </span>
                  <span className={row.status === "sent" ? "chip-success" : "chip-danger"}>
                    {row.status === "sent" ? "وصل" : "فشل"}
                  </span>
                  {row.error ? <span className="text-destructive">{row.error}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="لا أحداث تحويل بعد"
          description={
            capiAccounts.length
              ? "سيظهر هنا حدث الشراء تلقائياً عند تأكيد أول طلب."
              : "فعّل CAPI على حساب Meta في الأعلى، ثم سيُرسل حدث الشراء عند تأكيد الطلبات."
          }
        />
      ) : (
        <div className="max-h-[320px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
              <tr>
                <th className={HEAD}>الوقت</th>
                <th className={HEAD}>المنصة</th>
                <th className={HEAD}>الحدث</th>
                <th className={HEAD}>الطلب</th>
                <th className={HEAD}>القيمة</th>
                <th className={HEAD}>الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((event) => {
                const status = STATUS[event.status] || STATUS.skipped;
                return (
                  <tr key={event.id} className="hover:bg-paper-2/70">
                    <td className="num whitespace-nowrap px-3 py-2 text-[11.5px] text-muted-foreground">
                      {event.sent_at ? formatDateTime(event.sent_at) : "—"}
                    </td>
                    <td className="px-3 py-2 text-[12px] text-foreground">{event.platform === "meta" ? "Meta" : event.platform === "tiktok" ? "TikTok" : event.platform}</td>
                    <td className="px-3 py-2 text-[12px] text-muted-foreground">{event.event_name}</td>
                    <td className="num px-3 py-2 text-[12px] text-foreground">{event.order_number || "—"}</td>
                    <td className="num px-3 py-2 text-[12px] text-foreground">{formatMoney(event.value)}</td>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-medium", status.tone)}>{status.label}</span>
                      {event.error ? <p className="mt-1 line-clamp-1 text-[10px] text-destructive">{event.error}</p> : null}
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