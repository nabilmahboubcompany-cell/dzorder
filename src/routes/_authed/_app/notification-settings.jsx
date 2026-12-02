import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, BellRing, Loader2, Mail, MessageSquare, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { getNotificationPreferences, saveNotificationPreferences } from "@/lib/notification-fns";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import NotificationMatrix from "@/components/notifications/NotificationMatrix";

export const Route = createFileRoute("/_authed/_app/notification-settings")({
  component: NotificationSettingsPage,
});

function NotificationSettingsPage() {
  const queryClient = useQueryClient();
  const fetchPrefs = useServerFn(getNotificationPreferences);
  const savePrefs = useServerFn(saveNotificationPreferences);
  const { data, isLoading } = useQuery({ queryKey: ["notification-prefs"], queryFn: () => fetchPrefs() });
  const [disabled, setDisabled] = useState([]);
  const [emailEnabled, setEmailEnabled] = useState(false);

  useEffect(() => {
    if (!data) return;
    setDisabled(data.disabled_categories || []);
    setEmailEnabled(!!data.email_enabled);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => savePrefs({ data: { disabled_categories: disabled, email_enabled: emailEnabled } }),
    onSuccess: () => {
      toast.success("تم حفظ تفضيلات الإشعارات");
      queryClient.invalidateQueries({ queryKey: ["notification-prefs"] });
      queryClient.invalidateQueries({ queryKey: ["notification-center"] });
    },
    onError: (error) => toast.error(error?.message || "تعذّر الحفظ"),
  });

  if (isLoading || !data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const toggleCategory = (value) => {
    setDisabled((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  };

  return (
    <div>
      <Link
        to="/notifications"
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" /> الإشعارات
      </Link>

      <PageHeader
        title="تفضيلات الإشعارات"
        description="اختر ما يصلك داخل المنصة، وبريدك الإلكتروني عند توفره"
        action={
          <Button
            className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            حفظ
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="h-fit">
          <PanelHeader
            title="الفئات"
            description="إلغاء التحديد يعطّل إشعارات هذه الفئة داخل المنصة"
            action={
              <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-accent-foreground">
                <BellRing className="h-4 w-4" strokeWidth={1.75} />
              </span>
            }
          />
          <div className="space-y-2 p-4">
            {data.categories.map((category) => (
              <label
                key={category.value}
                className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-paper-2/40 p-3 transition-colors hover:bg-paper-2"
              >
                <Checkbox
                  checked={!disabled.includes(category.value)}
                  onCheckedChange={() => toggleCategory(category.value)}
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-[12.5px] font-semibold text-foreground">{category.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                    {category.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader
              title="إشعارات البريد"
              description="تُرسل عبر مزود البريد عند وصول طلب جديد وردود الدعم"
              action={
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
                </div>
              }
            />
            <div className="p-4">
              <p className="rounded-md border border-border bg-paper-2/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                يُرسل البريد فقط إلى عنوان حسابك المسجّل. تُسجَّل حالة كل محاولة إرسال مع الإشعار، ولا يُعلن عن إرسال لم
                يتم.
              </p>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="رسائل SMS"
              description="غير مفعّلة — تحتاج مزود رسائل واعتماداً منفصلاً"
              action={
                <span className="grid h-8 w-8 place-items-center rounded-md bg-paper-2 text-muted-foreground">
                  <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                </span>
              }
            />
            <div className="p-4">
              <p className="flex items-start gap-1.5 rounded-md px-3 py-2.5 text-[11.5px] leading-relaxed chip-warning">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                لن تُرسل أي رسالة SMS حتى يتم ربط مزود معتمد. لا تُحتسب رسائل وهمية.
              </p>
            </div>
          </Panel>

          <p className="px-1 text-[11px] text-muted-foreground">
            الإشعارات خاصة بمتجرك وحسابك: لا يراها أعضاء آخرون خارج متجرك.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <NotificationMatrix />
      </div>
    </div>
  );
}