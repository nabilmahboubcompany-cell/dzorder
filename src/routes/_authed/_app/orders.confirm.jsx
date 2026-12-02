import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Clock3, Loader2, ShoppingBag, Store, XCircle } from "lucide-react";
import { getConfirmationBoard } from "@/lib/orders-fns";
import { setOrderTrack } from "@/lib/order-ops-fns";
import { updateOrderStatus } from "@/lib/seller-fns";
import { formatDateTime, formatMoney } from "@/lib/constants";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import ConfirmationQueueCard from "@/components/orders/ConfirmationQueueCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authed/_app/orders/confirm")({
  component: ConfirmationCenterPage,
});

function Stat({ label, value, hint, tone = "text-navy-900" }) {
  return (
    <div className="rounded-xl border border-navy-100 bg-white p-3.5">
      <p className="text-[11px] text-navy-400">{label}</p>
      <p className={`num mt-1 text-xl font-bold ${tone}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-navy-400">{hint}</p> : null}
    </div>
  );
}

function ConfirmationCenterPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["confirmation-board"],
    queryFn: () => getConfirmationBoard(),
    refetchOnWindowFocus: true,
  });

  const counters = data?.counters ?? {};
  const queue = data?.queue ?? [];
  const flagged = queue.filter((order) => order.risk?.blocked || order.risk?.duplicate).length;

  const statusMutation = useMutation({
    mutationFn: (payload) => updateOrderStatus({ data: payload }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries();
      toast.success(variables.status === "confirmed" ? "تم تأكيد الطلب وحجز مخزونه" : variables.status === "cancelled" ? "تم رفض الطلب" : "تم تأجيل الطلب");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث الطلب"),
  });

  const noAnswerMutation = useMutation({
    mutationFn: (order) =>
      setOrderTrack({ data: { order_id: order.id, track: "confirmation", value: "no_answer", note: "لا يوجد رد" } }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("سُجّل «بلا جواب» — الطلب في طابور التدخل");
    },
    onError: (error) => toast.error(error?.message || "تعذر تسجيل النتيجة"),
  });

  const decide = (order, status, note) => {
    statusMutation.mutate({ order_id: order.id, status, note });
  };

  const dateLabel = useMemo(() => {
    const key = data?.today;
    if (!key) return "";
    return new Date(`${key}T12:00:00`).toLocaleDateString("ar-DZ", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }, [data?.today]);

  return (
    <div>
      <PageHeader
        title="تأكيد الطلبيات"
        description={`راجع كل طلب جديد، أكّده أو ارفضه بسبب واضح — ${dateLabel}`}
        action={
          <Link to="/orders">
            <Button variant="outline" className="gap-2 border-navy-200">
              <ShoppingBag className="h-4 w-4" /> كل الطلبات
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
            <Stat label="طلبات اليوم" value={counters.received ?? 0} />
            <Stat label="بانتظار التأكيد" value={counters.awaiting ?? 0} tone="text-amber-600" hint="في قائمة الانتظار" />
            <Stat label="مؤكدة اليوم" value={counters.confirmed ?? 0} tone="text-brand-700" />
            <Stat label="ملغاة اليوم" value={counters.cancelled ?? 0} tone="text-red-600" />
            <Stat label="نسبة التأكيد" value={counters.rate == null ? "—" : `${counters.rate}%`} hint="من قرارات اليوم" />
            <Stat
              label="قيمة المؤكدة اليوم"
              value={formatMoney(counters.confirmed_value ?? 0)}
              tone="text-navy-900"
              hint="طلبات اليوم المؤكدة"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-800">
                  <ClipboardCheck className="h-4 w-4 text-brand-600" /> قائمة التأكيد ({queue.length})
                  {flagged > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      <AlertTriangle className="h-3 w-3" /> {flagged} تحتاج انتباه
                    </span>
                  ) : null}
                </h2>
                <p className="text-[11px] text-navy-400">الأقدم أولاً</p>
              </div>

              {queue.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="لا طلبات بانتظار التأكيد"
                  description="كل الطلبات الجديدة تمت معالجتها. شارك رابط متجرك لتصل طلبات أكثر."
                  action={
                    <Link to="/store">
                      <Button className="gap-2 bg-brand-600 hover:bg-brand-700">
                        <Store className="h-4 w-4" /> مشاركة رابط المتجر
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {queue.map((order) => (
                    <ConfirmationQueueCard
                      key={order.id}
                      order={order}
                      busy={statusMutation.isPending || noAnswerMutation.isPending}
                      onConfirm={(item) => decide(item, "confirmed", "تم التأكيد عبر مركز التأكيد")}
                      onReject={(item, reason) => decide(item, "cancelled", reason)}
                      onDefer={(item) => decide(item, "pending", "متابعة لاحقة")}
                      onNoAnswer={(item) => noAnswerMutation.mutate(item)}
                    />
                  ))}
                </div>
              )}
            </div>

            <Card className="border-navy-100">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock3 className="h-4 w-4 text-navy-400" /> سجل اليوم
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0">
                {(data?.decisions ?? []).length === 0 ? (
                  <p className="text-sm text-navy-500">لم تُتخذ قرارات اليوم بعد. كل تأكيد أو رفض سيظهر هنا فوراً.</p>
                ) : (
                  data.decisions.map((entry) => {
                    const confirmed = entry.status === "confirmed";
                    return (
                      <div key={entry.id} className="flex items-start gap-2 border-b border-navy-100 pb-2.5 last:border-0 last:pb-0">
                        {confirmed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to="/orders/$orderId"
                              params={{ orderId: entry.order_id }}
                              className="num truncate text-xs font-semibold text-navy-800 hover:text-brand-700"
                            >
                              {entry.order_number || "طلب"}
                            </Link>
                            <span className="num text-xs font-semibold text-navy-700">{formatMoney(entry.total)}</span>
                          </div>
                          <p className="truncate text-[11px] text-navy-500">
                            {entry.customer_name} — {confirmed ? "مؤكد" : "مرفوض"}
                          </p>
                          {entry.note ? <p className="truncate text-[11px] text-navy-400">{entry.note}</p> : null}
                          <p className="text-[10px] text-navy-300">{formatDateTime(entry.date)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}