import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, Loader2, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { getNotificationMatrix, saveNotificationMatrix, sendTestNotification } from "@/lib/notification-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

export default function NotificationMatrix() {
  const queryClient = useQueryClient();
  const fetchMatrix = useServerFn(getNotificationMatrix);
  const saveMatrix = useServerFn(saveNotificationMatrix);
  const testNotification = useServerFn(sendTestNotification);

  const { data, isLoading } = useQuery({ queryKey: ["notification-matrix"], queryFn: () => fetchMatrix() });
  const [rules, setRules] = useState([]);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [testResults, setTestResults] = useState(null);

  useEffect(() => {
    if (!data) return;
    setRules(data.rules || []);
    setWhatsappNumber(data.whatsapp_number || "");
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => saveMatrix({ data: { rules, whatsapp_number: whatsappNumber } }),
    onSuccess: () => {
      toast.success("تم حفظ مصفوفة الإشعارات");
      queryClient.invalidateQueries({ queryKey: ["notification-matrix"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  const testMutation = useMutation({
    mutationFn: (event) => testNotification({ data: { event } }),
    onSuccess: (result) => {
      setTestResults(result.results || []);
      toast.success("تم تنفيذ الاختبار — راجع نتيجة كل قناة");
      queryClient.invalidateQueries({ queryKey: ["notification-center"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر إرسال الاختبار"),
  });

  const toggle = (event, channel) =>
    setRules((current) =>
      current.map((rule) => (rule.event === event ? { ...rule, [channel]: !rule[channel] } : rule)),
    );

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
        title="مصفوفة الإشعارات"
        description="لكل حدث: أين يصلك — داخل المنصة، واتساب أو بريد"
        action={
          <Button size="sm" className="gap-1.5" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            حفظ
          </Button>
        }
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-right text-[12px]">
          <thead className="border-b border-border bg-muted/30 text-[11px] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">الحدث</th>
              {data.channels.map((channel) => (
                <th key={channel.key} className="px-3 py-2.5 font-medium">
                  {channel.label}
                  {channel.key === "whatsapp" && !data.whatsapp_available ? (
                    <span className="mr-1 text-[9.5px]">(بلا مزود)</span>
                  ) : null}
                </th>
              ))}
              <th className="px-3 py-2.5 font-medium">اختبار</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.events.map((event) => {
              const rule = rules.find((item) => item.event === event.key) || { in_app: false, whatsapp: false, email: false };
              return (
                <tr key={event.key}>
                  <td className="px-4 py-2 font-medium">{event.label}</td>
                  {data.channels.map((channel) => (
                    <td key={channel.key} className="px-3 py-2">
                      <Checkbox
                        checked={!!rule[channel.key]}
                        onCheckedChange={() => toggle(event.key, channel.key)}
                        aria-label={`${event.label} — ${channel.label}`}
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 text-[10.5px]"
                      onClick={() => testMutation.mutate(event.key)}
                      disabled={testMutation.isPending}
                    >
                      {testMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                      إرسال
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 border-t border-border p-4 sm:grid-cols-2 sm:px-5">
        <div>
          <Label className="text-[12px]">رقم واتساب للتاجر</Label>
          <Input
            dir="ltr"
            value={whatsappNumber}
            onChange={(event) => setWhatsappNumber(event.target.value)}
            placeholder="0550123456"
            className="mt-1 h-9 text-[12px]"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            يُحفظ للاستخدام عند ربط مزود واتساب. القناة لا ترسل فعلياً قبل الربط.
          </p>
        </div>
        <div className="rounded-md border border-border bg-paper-2/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
          <p className="flex items-center gap-1.5 font-semibold text-foreground"><BellRing className="h-3.5 w-3.5" /> نتيجة الاختبار</p>
          {testResults?.length ? (
            <ul className="mt-1.5 space-y-1">
              {testResults.map((row) => (
                <li key={row.channel}>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] ${row.status === "success" ? "chip-success" : row.status === "failed" ? "chip-danger" : "chip-neutral"}`}>
                    {row.status}
                  </span>{" "}
                  {row.channel}: {row.message}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1">اضغط «إرسال» على أي حدث لاختبار قنواته.</p>
          )}
        </div>
      </div>
    </Panel>
  );
}