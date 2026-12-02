import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Inbox, Loader2, Megaphone, Plus, ShoppingBag, Users } from "lucide-react";
import { toast } from "sonner";
import { deleteCampaign, getMarketingOverview, markRecipient } from "@/lib/marketing-fns";
import { channelLink } from "@/lib/marketing";
import { PageHeader, Panel, PanelHeader, StatCard, EmptyState } from "@/components/dashboard/ui";
import { ConfirmDialog } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import CampaignDialog from "@/components/marketing/CampaignDialog";
import CampaignCard from "@/components/marketing/CampaignCard";
import OutboxList from "@/components/marketing/OutboxList";

export const Route = createFileRoute("/_authed/_app/marketing")({
  head: () => ({ meta: [{ title: "مركز التسويق — DzOrder" }] }),
  component: MarketingPage,
});

function MarketingPage() {
  const queryClient = useQueryClient();
  const fetchOverview = useServerFn(getMarketingOverview);
  const mark = useServerFn(markRecipient);
  const remove = useServerFn(deleteCampaign);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["marketing-overview"],
    queryFn: () => fetchOverview(),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["marketing-overview"] });

  const markMutation = useMutation({
    mutationFn: ({ id, status }) => mark({ data: { id, status } }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error(error?.message || "تعذر تحديث الرسالة"),
    onSettled: () => setBusyId(""),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف الحملة");
      setPendingDelete("");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const sendRow = (row) => {
    window.open(channelLink(row.channel, row.phone, row.body), "_blank", "noopener,noreferrer");
    setBusyId(row.id);
    markMutation.mutate({ id: row.id, status: "sent" });
  };

  const skipRow = (row) => {
    setBusyId(row.id);
    markMutation.mutate({ id: row.id, status: "skipped" });
  };

  const stats = data?.stats || {};
  const due = data?.outbox?.due || [];
  const later = data?.outbox?.later || [];
  const campaigns = data?.campaigns || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="مركز التسويق"
        description="حملات واتساب وSMS لزبائنك، ورسائل أتمتة تُجهَّز تلقائياً عند كل طلب أو تسليم أو سلة متروكة."
        action={
          <Button className="gap-2" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> حملة جديدة
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="رسائل جاهزة للإرسال" value={stats.pending || 0} icon={Inbox} hint="في صندوق الإرسال" tone="brand" />
        <StatCard label="أُرسلت (30 يوماً)" value={stats.sentLast30 || 0} icon={Megaphone} hint="واتساب وSMS" />
        <StatCard label="طلبات من الحملات" value={stats.convertedTotal || 0} icon={ShoppingBag} hint="إسناد تلقائي بالرقم" />
        <StatCard label="حملات نشطة" value={stats.activeCampaigns || 0} icon={Users} hint="قيد التنفيذ" />
      </div>

      <Panel>
        <PanelHeader
          title="صندوق الإرسال"
          description="اضغط زر القناة ليفتح واتساب أو الرسائل على هاتفك بالرسالة جاهزة، ثم يُسجَّل الإرسال تلقائياً."
        />
        {isLoading ? (
          <div className="grid place-items-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : due.length ? (
          <>
            <OutboxList rows={due} onSend={sendRow} onSkip={skipRow} busyId={busyId} />
            {later.length ? (
              <p className="border-t border-line px-4 py-2 text-xs text-muted-foreground">
                و{later.length} رسالة مجدولة ستظهر هنا عند حلول وقتها.
              </p>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={Inbox}
            title="صندوق الإرسال فارغ"
            description="أنشئ حملة أو قاعدة أتمتة، وستظهر الرسائل الجاهزة هنا مع اسم كل زبون ورقمه."
          />
        )}
      </Panel>

      <Panel>
        <PanelHeader title="الحملات" description="كل حملة تحتفظ بعدد المستهدفين وعدد ما أُرسل وعدد الطلبات الناتجة عنها." />
        {isLoading ? (
          <div className="grid place-items-center py-14">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : campaigns.length ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onDelete={setPendingDelete}
                deleting={deleteMutation.isPending && pendingDelete === campaign.id}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Megaphone}
            title="لا توجد حملات بعد"
            description="ابدأ بحملة لزبائن استلموا طلباً سابقاً: أعلى نسبة استجابة وأقل تكلفة."
          />
        )}
      </Panel>

      <CampaignDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreated={refresh} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete("")}
        title="حذف الحملة؟"
        description="ستُحذف الحملة مع كل رسائلها غير المرسلة. الرسائل المرسلة تبقى في سجل الطلبات فقط."
        confirmLabel="حذف"
        pending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(pendingDelete)}
      />
    </div>
  );
}