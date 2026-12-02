import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Ban, Loader2, PhoneCall, Repeat2, ShieldPlus } from "lucide-react";
import { toast } from "sonner";
import { blockCustomer, getRiskOverview } from "@/lib/growth-fns";
import { PageHeader, Panel, PanelHeader, StatCard, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import BlockedList from "@/components/growth/BlockedList";
import SuspiciousList from "@/components/growth/SuspiciousList";

export const Route = createFileRoute("/_authed/_app/risk")({
  head: () => ({ meta: [{ title: "حماية الطلبات — DzOrder" }] }),
  component: RiskPage,
});

function RiskPage() {
  const queryClient = useQueryClient();
  const fetchRisk = useServerFn(getRiskOverview);
  const block = useServerFn(blockCustomer);
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["risk-overview"], queryFn: () => fetchRisk() });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["risk-overview"] });

  const blockMutation = useMutation({
    mutationFn: () => block({ data: { phone, reason } }),
    onSuccess: (result) => {
      toast.success(result.already ? "الرقم محظور مسبقاً" : "تم حظر الرقم");
      setPhone("");
      setReason("");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحظر"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) return toast.error("رقم الهاتف غير صالح");
    blockMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="حماية الطلبات"
        description="اعرف قبل الاتصال: من هذا الرقم، كم طلباً سجّل، وكم رجع. واحظر الأرقام التي تستهلك وقتك بلا فائدة."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="أرقام محظورة" value={data?.blocked?.length || 0} icon={Ban} hint="تُنبَّه عند طلب جديد" />
        <StatCard label="طلبات مكررة" value={data?.duplicateOrders || 0} icon={Repeat2} hint="نفس الرقم خلال 7 أيام" />
        <StatCard label="نسبة المرتجع" value={`${data?.returnRate || 0}%`} icon={AlertTriangle} hint="من الطلبات المشحونة" tone="brand" />
      </div>

      <Panel>
        <PanelHeader title="حظر رقم" description="يُسجَّل الرقم مع السبب، ويظهر التنبيه عند أي طلب جديد منه." />
        <form onSubmit={submit} className="flex flex-col gap-2 p-4 sm:flex-row">
          <Input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0550 00 00 00"
            inputMode="tel"
            dir="ltr"
            className="sm:max-w-[200px]"
          />
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="سبب الحظر (اختياري)"
            className="flex-1"
          />
          <Button type="submit" className="gap-2" disabled={blockMutation.isPending}>
            {blockMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldPlus className="h-4 w-4" />} حظر
          </Button>
        </form>
      </Panel>

      <Panel>
        <PanelHeader title="قائمة الحظر" description="الأرقام التي لا تريد استقبال طلبات منها." />
        {isLoading ? (
          <div className="grid place-items-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : data?.blocked?.length ? (
          <BlockedList rows={data.blocked} onChanged={refresh} />
        ) : (
          <EmptyState icon={Ban} title="قائمة الحظر فارغة" description="أضف رقماً عندما يتكرر إلغاء طلباته أو يرفض الاستلام." />
        )}
      </Panel>

      <Panel>
        <PanelHeader title="طلبات تحتاج مراجعة" description="أرقام لها أكثر من طلب خلال 7 أيام، أو سجل إرجاع." />
        {isLoading ? (
          <div className="grid place-items-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : data?.suspicious?.length ? (
          <SuspiciousList rows={data.suspicious} onChanged={refresh} />
        ) : (
          <EmptyState
            icon={PhoneCall}
            title="لا شيء يحتاج مراجعة"
            description="سيظهر هنا أي رقم يشتبه النظام في تكراره قبل أن يؤكده فريقك."
          />
        )}
      </Panel>
    </div>
  );
}