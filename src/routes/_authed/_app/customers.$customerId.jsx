import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Loader2, MessageCircle, Tag } from "lucide-react";
import { getCustomerDetail, updateCustomer } from "@/lib/customers-fns";
import { formatDate, formatMoney, formatNumber, segmentLabel } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authed/_app/customers/$customerId")({
  component: CustomerDetailPage,
});

function InfoRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0 last:pb-0">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="text-[13px] font-medium text-foreground">{children}</span>
    </div>
  );
}

function CustomerDetailPage() {
  const { customerId } = Route.useParams();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["customer", customerId],
    queryFn: () => getCustomerDetail({ data: { id: customerId } }),
  });

  useEffect(() => {
    if (!data?.customer) return;
    setNotes(data.customer.notes || "");
    setTags((data.customer.tags || []).join("، "));
  }, [data?.customer?.id]);

  const mutation = useMutation({
    mutationFn: (payload) => updateCustomer({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("تم حفظ بيانات الزبون");
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!data) {
    return <EmptyState title="الزبون غير موجود" description="ربما تم حذفه أو لا ينتمي إلى متجرك." />;
  }

  const { customer, stats, segments, orders } = data;
  const whatsapp = `https://wa.me/213${String(customer.phone || "").replace(/\D/g, "").slice(-9)}`;

  return (
    <div>
      <Link
        to="/customers"
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" /> رجوع للزبائن
      </Link>

      <PageHeader
        title={customer.full_name}
        description={`${formatNumber(stats.orders_count)} طلب — آخر شراء ${formatDate(stats.last_order_date)}`}
        action={
          <a href={whatsapp} target="_blank" rel="noreferrer">
            <Button className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600">
              <MessageCircle className="h-4 w-4" /> واتساب
            </Button>
          </a>
        }
      />

      {segments.length ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {segments.map((item) => (
            <span
              key={item}
              className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-foreground"
            >
              {segmentLabel(item)}
            </span>
          ))}
        </div>
      ) : null}

      <KpiRow
        className="sm:grid-cols-5"
        items={[
          { label: "الطلبات", value: formatNumber(stats.orders_count), hint: "كل الطلبات" },
          { label: "طلبات مسلّمة", value: formatNumber(stats.delivered_count), hint: "مكتملة" },
          { label: "ملغاة / مرفوضة", value: formatNumber(stats.cancelled_count + stats.refused_count), hint: "لم تُسلّم" },
          { label: "إجمالي الإنفاق", value: data?.can_read_finance ? formatMoney(stats.total_spent) : "غير متاح", hint: "قيمة مشترياته" },
          { label: "LTV", value: data?.can_read_finance ? formatMoney(stats.ltv) : "غير متاح", hint: "قيمة الطلبات المسلّمة" },
        ]}
      />

      {data.blocked ? (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] text-red-700">
          زبون محظور — سبب الحظر: {data.blocked.reason || "غير مسجل"}
          {data.blocked.blocked_by ? ` (بواسطة ${data.blocked.blocked_by})` : ""}
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 divide-x divide-x-reverse divide-border overflow-hidden rounded-lg border border-border bg-card">
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">إيرادات محققة</p>
          <p className="num mt-2 font-display text-[22px] font-bold leading-none tracking-tight text-foreground sm:text-[26px]">
            {data?.can_read_finance ? formatMoney(stats.delivered_revenue) : "غير متاح"}
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">من الطلبات المسلّمة</p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">متوسط قيمة الطلب</p>
          <p className="num mt-2 font-display text-[22px] font-bold leading-none tracking-tight text-foreground sm:text-[26px]">
            {data?.can_read_finance ? formatMoney(stats.avg_order_value) : "غير متاح"}
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">لكل طلب</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader title="معلومات التواصل" description="بيانات التوصيل المسجلة" />
            <div className="px-4 pb-2 pt-1 sm:px-5">
              <InfoRow label="الهاتف">
                <span className="num" dir="ltr">
                  {customer.phone}
                </span>
              </InfoRow>
              {customer.secondary_phone ? (
                <InfoRow label="هاتف ثانٍ">
                  <span className="num" dir="ltr">
                    {customer.secondary_phone}
                  </span>
                </InfoRow>
              ) : null}
              <InfoRow label="الولاية">{customer.wilaya_name || "—"}</InfoRow>
              <InfoRow label="البلدية">{customer.municipality || "—"}</InfoRow>
              <InfoRow label="العنوان">{customer.address || "—"}</InfoRow>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="الوسوم والملاحظات" description="تنظيم داخلي يظهر لك فقط" />
            <div className="space-y-3 p-4">
              <div className="space-y-1.5">
                <Label className="text-[12px]">الوسوم (مفصولة بفاصلة)</Label>
                <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="VIP، جملة، صعب التواصل" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[12px]">ملاحظات داخلية</Label>
                <Textarea
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="ملاحظات تظهر لك فقط"
                />
              </div>
              <Button
                className="h-10 w-full gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                disabled={mutation.isPending}
                onClick={() =>
                  mutation.mutate({
                    id: customer.id,
                    notes,
                    tags: tags
                      .split(/[،,]/)
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  })
                }
              >
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Tag className="h-4 w-4" />} حفظ
              </Button>
            </div>
          </Panel>

          <Panel>
            <PanelHeader
              title="سجل التواصل الموحّد"
              description={`${(data.communication || []).length} حدث — مكالمات ورسائل وملاحظات`}
            />
            <div className="max-h-[420px] space-y-2 overflow-y-auto px-4 py-4 sm:px-5">
              {(data.communication || []).length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">لا سجل تواصل بعد.</p>
              ) : (
                data.communication.map((entry) => (
                  <div key={entry.id} className="border-r-2 border-primary/25 pr-3">
                    <p className="text-[12px] font-semibold text-foreground">
                      {entry.title}
                      <span className="ms-1.5 rounded-full bg-paper-3 px-1.5 py-0.5 text-[9.5px] font-medium text-muted-foreground">
                        {entry.type === "call" ? "مكالمة" : entry.type === "message" ? "رسالة" : "ملاحظة"}
                      </span>
                    </p>
                    {entry.body ? <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">{entry.body}</p> : null}
                    <p className="text-[10px] text-muted-foreground">
                      {formatDate(entry.date)}
                      {entry.meta ? ` — ${entry.meta}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Panel>
        </div>

        <Panel className="h-fit">
          <PanelHeader title="سجل الطلبات الكامل" description={`${formatNumber(orders.length)} طلب`} />
          {orders.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-muted-foreground">لا توجد طلبات مسجلة.</p>
          ) : (
            <div className="divide-y divide-border">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  to="/orders/$orderId"
                  params={{ orderId: order.id }}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper-2/70 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="num text-[12.5px] font-semibold text-foreground">{order.order_number}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(order.created_date)} — {order.items_count} قطعة — {order.wilaya_name || "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="num text-[13px] font-semibold text-foreground">{data?.can_read_finance ? formatMoney(order.total) : "غير متاح"}</span>
                    <StatusBadge status={order.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}