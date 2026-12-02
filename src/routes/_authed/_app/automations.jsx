import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCheck, Loader2, Plus, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  deleteAutomationRule,
  getAutomationLog,
  listAutomationRules,
  saveAutomationRule,
} from "@/lib/marketing-fns";
import { getAutomationRunner } from "@/lib/automation-fns";
import { PageHeader, Panel, PanelHeader, StatCard, EmptyState } from "@/components/dashboard/ui";
import { ConfirmDialog } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import RuleCard from "@/components/marketing/RuleCard";
import RuleDialog from "@/components/marketing/RuleDialog";
import AutomationRunner from "@/components/marketing/AutomationRunner";
import { formatDateTime } from "@/lib/constants";

export const Route = createFileRoute("/_authed/_app/automations")({
  head: () => ({ meta: [{ title: "أتمتة الرسائل — DzOrder" }] }),
  component: AutomationsPage,
});

function AutomationsPage() {
  const queryClient = useQueryClient();
  const fetchRules = useServerFn(listAutomationRules);
  const fetchLog = useServerFn(getAutomationLog);
  const save = useServerFn(saveAutomationRule);
  const remove = useServerFn(deleteAutomationRule);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pendingDelete, setPendingDelete] = useState("");
  const [busyId, setBusyId] = useState("");

  const fetchRunner = useServerFn(getAutomationRunner);
  const { data: rules = [], isLoading } = useQuery({ queryKey: ["automation-rules"], queryFn: () => fetchRules() });
  const { data: log = [] } = useQuery({ queryKey: ["automation-log"], queryFn: () => fetchLog() });
  const { data: runner } = useQuery({ queryKey: ["automation-runner"], queryFn: () => fetchRunner() });
  // الإرسال التلقائي لا يحدث إلا برابط Webhook عامل على المتجر.
  const hasWebhook = !!runner?.hasWebhook;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["automation-rules"] });
    queryClient.invalidateQueries({ queryKey: ["automation-log"] });
  };

  const toggleMutation = useMutation({
    mutationFn: (rule) =>
      save({
        data: {
          id: rule.id,
          name: rule.name,
          trigger: rule.trigger,
          delay_hours: rule.delay_hours,
          channel: rule.channel,
          body: rule.body,
          is_active: !rule.is_active,
        },
      }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error(error?.message || "تعذر التحديث"),
    onSettled: () => setBusyId(""),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف القاعدة");
      setPendingDelete("");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (rule) => {
    setEditing(rule);
    setDialogOpen(true);
  };
  const toggle = (rule) => {
    setBusyId(rule.id);
    toggleMutation.mutate(rule);
  };

  const activeCount = rules.filter((rule) => rule.is_active).length;
  const totalSent = rules.reduce((sum, rule) => sum + (rule.sent_count || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="أتمتة الرسائل"
        description="قواعد تعمل وحدها: ترحيب بكل طلب، شكر وطلب تقييم بعد التسليم، وتذكير من ترك سلته."
        action={
          <Button className="gap-2" onClick={openNew}>
            <Plus className="h-4 w-4" /> قاعدة جديدة
          </Button>
        }
      />

      <div
        role="status"
        className={
          hasWebhook
            ? "rounded-lg border border-[#bfe3cf] bg-[#eef8f2] px-4 py-3 text-[12.5px] leading-relaxed text-[#17804d]"
            : "rounded-lg border border-[#f0d9a8] bg-[#fdf6e7] px-4 py-3 text-[12.5px] leading-relaxed text-[#8a5a14]"
        }
      >
        {hasWebhook
          ? "الإرسال التلقائي مفعّل: بعد كل حدث مطابق تُرسل الرسالة عبر رابط Webhook المتجر، ويُسجّل نجاحها أو فشلها."
          : "وضع التجهيز اليدوي: الرسائل تُجهَّز فقط ولا تُرسل تلقائياً. لتفعيل الإرسال الآلي اربط رابط Webhook للمتجر من صفحة التكاملات."}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="قواعد مفعّلة" value={activeCount} icon={Zap} hint={`من ${rules.length} قاعدة`} tone="brand" />
        <StatCard
          label={hasWebhook ? "رسائل أُرسلت تلقائياً" : "رسائل جُهّزت"}
          value={totalSent}
          icon={CheckCheck}
          hint={hasWebhook ? "من كل القواعد" : "بانتظار الإرسال اليدوي"}
        />
        <StatCard label="آخر رسالة" value={log[0] ? formatDateTime(log[0].sent_at).slice(0, 10) : "—"} icon={Zap} hint={log[0]?.customer_name || "لا شيء بعد"} />
      </div>

      <AutomationRunner />

      <Panel>
        <PanelHeader title="القواعد" description="أوقف أي قاعدة بمفتاح التشغيل دون حذفها." />
        {isLoading ? (
          <div className="grid place-items-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : rules.length ? (
          rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              busy={busyId === rule.id}
              onEdit={openEdit}
              onToggle={toggle}
              onDelete={setPendingDelete}
            />
          ))
        ) : (
          <EmptyState
            icon={Zap}
            title="لا توجد قواعد بعد"
            description="أضف قاعدة ترحيب عند وصول طلب جديد: تُجهَّز الرسالة تلقائياً لكل زبون."
            action={
              <Button className="gap-2" onClick={openNew}>
                <Plus className="h-4 w-4" /> قاعدة جديدة
              </Button>
            }
          />
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title={hasWebhook ? "سجل الرسائل المرسلة" : "الرسائل المجهّزة"}
          description={hasWebhook ? "آخر الرسائل التي أرسلتها القواعد عبر Webhook." : "جُهّزت من القواعد ولم تُرسل تلقائياً بعد."}
        />
        {log.length ? (
          <ul className="divide-y divide-line">
            {log.map((row) => (
              <li key={row.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {row.customer_name || "زبون"}
                    <span className="num mr-2 text-xs font-normal text-muted-foreground" dir="ltr">{row.phone}</span>
                  </p>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{row.body}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(row.sent_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={CheckCheck} title="لا رسائل بعد" description="عند أول طلب أو تسليم ستظهر الرسائل هنا بعد إرسالها." />
        )}
      </Panel>

      <RuleDialog open={dialogOpen} onOpenChange={setDialogOpen} rule={editing} onSaved={refresh} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete("")}
        title="حذف القاعدة؟"
        description="ستتوقف القاعدة فوراً وتُحذف رسائلها التي لم تُرسل بعد."
        confirmLabel="حذف"
        pending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(pendingDelete)}
      />
    </div>
  );
}