import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Copy, Eye, EyeOff, KeyRound, Loader2, RefreshCw, Send, Webhook } from "lucide-react";
import { toast } from "sonner";
import { getWebhookSettings, saveWebhookSettings, sendTestWebhook } from "@/lib/webhook-fns";
import { WEBHOOK_EVENTS } from "@/lib/webhook-retry.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

export default function WebhookSettingsPanel() {
  const queryClient = useQueryClient();
  const fetchSettings = useServerFn(getWebhookSettings);
  const saveSettings = useServerFn(saveWebhookSettings);
  const testWebhook = useServerFn(sendTestWebhook);

  const { data, isLoading } = useQuery({ queryKey: ["webhook-settings"], queryFn: () => fetchSettings() });
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState([]);
  const [showSecret, setShowSecret] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (!data) return;
    setUrl(data.url || "");
    setEvents(Array.isArray(data.events) ? data.events : []);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => saveSettings({ data: payload }),
    onSuccess: () => {
      toast.success("تم حفظ إعدادات Webhook");
      queryClient.invalidateQueries({ queryKey: ["webhook-settings"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  const testMutation = useMutation({
    mutationFn: () => testWebhook(),
    onSuccess: (result) => {
      setTestResult(result);
      if (result.status === "delivered") toast.success("وصلت التجربة بنجاح");
      else toast.error(result.error || "لم تصل التجربة — راجع السجل");
      queryClient.invalidateQueries({ queryKey: ["webhook-deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["integration-log"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر إرسال التجربة"),
  });

  const toggleEvent = (value) => {
    setEvents((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  };

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذّر النسخ — حدّد النص يدوياً");
    }
  };

  if (isLoading || !data) {
    return (
      <Panel className="grid place-items-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        title="إعداد Webhook"
        description="رابط HTTPS عام + سر مشترك لتوقيع كل حدث"
        action={
          <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-accent-foreground">
            <Webhook className="h-4 w-4" strokeWidth={1.75} />
          </span>
        }
      />
      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <Label className="text-[12px]">رابط الاستقبال</Label>
          <Input
            dir="ltr"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/hooks/dzorder"
            className="mt-1 h-9 font-mono text-[12px]"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            يُرسل كل حدث كـ POST مع ترويسات x-dzorder-event وx-dzorder-signature (HMAC-SHA256 للجسم بالسر).
          </p>
        </div>

        <div>
          <Label className="text-[12px]">الأحداث المشترك بها</Label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {WEBHOOK_EVENTS.map((event) => (
              <label
                key={event.value}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-paper-2/40 px-3 py-2 text-[12px]"
              >
                <Checkbox checked={events.includes(event.value)} onCheckedChange={() => toggleEvent(event.value)} />
                <span className="flex-1">{event.label}</span>
                <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground">{event.value}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-[12px]">السر المشترك</Label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-paper-2/60 px-3 py-2">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-[11.5px]">
                {data.secret ? (showSecret ? data.secret : `${data.secret.slice(0, 12)}${"•".repeat(12)}`) : "لا يوجد سر بعد"}
              </span>
              {data.secret ? (
                <>
                  <button type="button" onClick={() => setShowSecret((value) => !value)} className="text-muted-foreground hover:text-foreground">
                    {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button type="button" onClick={() => copy(data.secret)} className="text-muted-foreground hover:text-foreground">
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : null}
            </div>
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => saveMutation.mutate({ url, events, rotate_secret: true })}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {data.secret ? "تدوير السر" : "إنشاء سر"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button className="gap-2" onClick={() => saveMutation.mutate({ url, events })} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            حفظ الإعدادات
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => testMutation.mutate()}
            disabled={testMutation.isPending || !data.url}
          >
            {testMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            إرسال ويبهوك تجريبي
          </Button>
        </div>

        {testResult ? (
          <p
            className={`rounded-md px-3 py-2 text-[11.5px] ${
              testResult.status === "delivered" ? "chip-success" : "chip-danger"
            }`}
          >
            {testResult.status === "delivered"
              ? `وصلت التجربة (HTTP ${testResult.http_status}).`
              : `فشلت التجربة: ${testResult.error || `HTTP ${testResult.http_status}`}`}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}