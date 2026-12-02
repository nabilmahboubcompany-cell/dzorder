import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Printer, Loader2, Truck } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { updateOrderStatus } from "@/lib/seller-fns";
import { assignOrders, getSellerOrderDetail, setOrderPayment } from "@/lib/orders-fns";
import { mergeOrders, setOrderTags, setOrderTrack } from "@/lib/order-ops-fns";
import { listOrderCallAttempts, logCallAttempt } from "@/lib/call-attempts-fns";
import { updateOrderDeliveryDetails } from "@/lib/delivery-fns";
import { refreshOrderPayment } from "@/lib/payments-fns";
import {
  NEXT_STATUSES,
  ORDER_STATUSES,
  confirmationMeta,
  deliveryMeta,
  formatDateTime,
  formatMoney,
  paymentLabel,
  paymentStatusMeta,
  statusMeta,
} from "@/lib/constants";
import { PageHeader, Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { OrderCustomerPanel } from "@/components/orders/OrderCustomerPanel";
import { OrderAssignmentPanel } from "@/components/orders/OrderAssignmentPanel";
import { OrderPrintSlip } from "@/components/orders/OrderPrintSlip";
import OrderTracksPanel from "@/components/orders/OrderTracksPanel";
import OrderDuplicatePanel from "@/components/orders/OrderDuplicatePanel";
import CallLogPanel from "@/components/orders/CallLogPanel";
import OrderStatusTagPanel from "@/components/orders/OrderStatusTagPanel";

export const Route = createFileRoute("/_authed/_app/orders/$orderId")({
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { orderId } = Route.useParams();
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const permissions = workspace?.access?.permissions || [];
  const canWriteOrders = permissions.includes("*") || permissions.includes("orders.write");
  const canWriteDelivery = permissions.includes("*") || permissions.includes("delivery.write");
  const queryClient = useQueryClient();
  const fetchOrderDetail = useServerFn(getSellerOrderDetail);
  const fetchCallLog = useServerFn(listOrderCallAttempts);
  const logCall = useServerFn(logCallAttempt);
  const [nextStatus, setNextStatus] = useState("");
  const [note, setNote] = useState("");
  const [tracking, setTracking] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [deliverySaving, setDeliverySaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => fetchOrderDetail({ data: { order_id: orderId } }),
  });

  const { data: callLog } = useQuery({
    queryKey: ["order-calls", orderId],
    queryFn: () => fetchCallLog({ data: { order_id: orderId } }),
  });

  const callMutation = useMutation({
    mutationFn: ({ outcome, note }) => logCall({ data: { order_id: orderId, outcome, note } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order-calls", orderId] });
      queryClient.invalidateQueries({ queryKey: ["confirmation-board"] });
      toast.success("تم تسجيل نتيجة المكالمة");
    },
    onError: (error) => toast.error(error?.message || "تعذر تسجيل المكالمة"),
  });

  const customerOrders = data?.customerOrders ?? [];
  const companies = data?.companies ?? [];

  const statusMutation = useMutation({
    mutationFn: (payload) => updateOrderStatus({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("تم تحديث حالة الطلب");
      setNote("");
      setNextStatus("");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث الحالة"),
  });

  const paymentMutation = useMutation({
    mutationFn: (payload) => setOrderPayment({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      toast.success("تم تحديث حالة الدفع");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث حالة الدفع"),
  });

  const assignMutation = useMutation({
    mutationFn: (memberId) => assignOrders({ data: { order_ids: [orderId], member_id: memberId } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["team-performance"] });
      if (result?.reason === "no_members") {
        toast.warning("لا يوجد عضو فريق بصلاحية إدارة الطلبات");
      } else {
        toast.success("تم إسناد الطلب");
      }
    },
    onError: (error) => toast.error(error?.message || "تعذر إسناد الطلب"),
  });

  const trackMutation = useMutation({
    mutationFn: (payload) => setOrderTrack({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      toast.success("تم تحديث مسار الحالة");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث المسار"),
  });

  const tagsMutation = useMutation({
    mutationFn: (tags) => setOrderTags({ data: { order_id: orderId, tags } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      toast.success("تم حفظ الوسوم");
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ الوسوم"),
  });

  const mergeMutation = useMutation({
    mutationFn: (ids) => mergeOrders({ data: { primary_id: orderId, duplicate_ids: ids } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(`تم دمج ${result.merged} طلب — إجمالي الطلب الآن ${formatMoney(result.total)}`);
    },
    onError: (error) => toast.error(error?.message || "تعذر دمج الطلبات"),
  });

  const verifyPayment = useMutation({
    mutationFn: () => refreshOrderPayment({ data: { order_id: orderId } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast[result.paid ? "success" : "warning"](
        result.paid ? "تم تأكيد الدفع الإلكتروني" : "الدفع لم يُؤكَّد بعد في بوابة SlickPay",
      );
    },
    onError: (error) => toast.error(error?.message || "تعذر التحقق من الدفع"),
  });

  const saveDelivery = async () => {
    setDeliverySaving(true);
    try {
      await updateOrderDeliveryDetails({
        data: {
          order_id: orderId,
          delivery_company_id: companyId || data?.order?.delivery_company_id || "",
          tracking_number: tracking || data?.order?.tracking_number || "",
        },
      });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
      toast.success("تم حفظ معلومات التوصيل");
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ معلومات التوصيل");
    } finally {
      setDeliverySaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!data) return null;

  const { order, items, history } = data;
  const allowed = NEXT_STATUSES[order.status] ?? [];
  const relatedOrders = customerOrders.filter((item) => item.id !== order.id);
  const payment = paymentStatusMeta(order.payment_status);
  // Over-quota orders arrive with the customer number hidden, so no WhatsApp link either.
  const waHref = order.quota_over
    ? ""
    : `https://wa.me/213${String(order.phone || "").replace(/\D/g, "").slice(-9)}?text=${encodeURIComponent(
        `مرحباً ${order.customer_name}، بخصوص طلبكم ${order.order_number} من ${store?.name || "متجرنا"} بمبلغ ${formatMoney(order.total)}.`,
      )}`;

  return (
    <div>
      <div className="no-print">
        <Link to="/orders" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
          <ArrowRight className="h-4 w-4" /> رجوع للطلبات
        </Link>

        <PageHeader
          title={`الطلب ${order.order_number}`}
          description={`${formatDateTime(order.created_date)} — ${order.items_count || items.length} قطعة`}
          action={
            <>
              <StatusBadge status={order.status} />
              <Button variant="outline" onClick={() => window.print()} className="gap-2">
                <Printer className="h-4 w-4" /> طباعة الوصل
              </Button>
            </>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="space-y-4">
            <OrderCustomerPanel
              order={order}
              summary={data.customerSummary || { orders: 0, delivered: 0, failed: 0, spent: 0 }}
              relatedOrders={relatedOrders}
              waHref={waHref}
            />

            <OrderDuplicatePanel
              order={order}
              duplicates={data.duplicates ?? []}
              canWrite={data.can_write_orders}
              busy={tagsMutation.isPending || mergeMutation.isPending}
              onMerge={(ids) => mergeMutation.mutate(ids)}
              onSaveTags={(tags) => tagsMutation.mutate(tags)}
            />

            <CallLogPanel
              attempts={callLog?.attempts ?? []}
              canWrite={data.can_write_orders}
              busy={callMutation.isPending}
              onLog={(outcome, note) => callMutation.mutate({ outcome, note })}
            />

            {Array.isArray(order.custom_answers) && order.custom_answers.length ? (
              <Panel>
                <PanelHeader title="إجابات فورم الطلب" />
                <div className="grid gap-2 px-4 py-4 sm:grid-cols-2 sm:px-5">
                  {order.custom_answers.map((answer) => (
                    <div key={answer.key} className="rounded-md bg-paper-2 px-3 py-2">
                      <p className="text-[10.5px] text-muted-foreground">{answer.label}</p>
                      <p className="mt-0.5 break-words text-[12.5px] font-medium text-foreground">
                        {answer.value || "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </Panel>
            ) : null}

            <Panel>
              <PanelHeader title="المنتجات" description={`${items.length} سطر`} />
              <div className="overflow-x-auto">
                <table className="w-full text-[12.5px]">
                  <thead className="bg-paper-2 text-[11px] text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 text-right font-medium sm:px-5">المنتج</th>
                      <th className="px-3 py-2 text-right font-medium">الخيار</th>
                      <th className="px-3 py-2 text-right font-medium">الكمية</th>
                      <th className="px-3 py-2 text-right font-medium">السعر</th>
                      <th className="px-4 py-2 text-right font-medium sm:px-5">المجموع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 font-medium text-foreground sm:px-5">{item.product_name}</td>
                        <td className="px-3 py-2.5 text-muted-foreground">{item.variant_label || "—"}</td>
                        <td className="num px-3 py-2.5">{item.quantity}</td>
                        <td className="num px-3 py-2.5">{formatMoney(item.unit_price)}</td>
                        <td className="num px-4 py-2.5 font-semibold sm:px-5">{formatMoney(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-1.5 border-t border-border px-4 py-4 text-[12.5px] sm:px-5">
                <div className="flex justify-between text-muted-foreground">
                  <span>المجموع الفرعي</span>
                  <span className="num">{formatMoney(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>التوصيل</span>
                  <span className="num">{formatMoney(order.delivery_fee)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-[14px] font-bold text-foreground">
                  <span>الإجمالي</span>
                  <span className="num">{formatMoney(order.total)}</span>
                </div>
                <p className="pt-1 text-[11px] text-muted-foreground">
                  طريقة الدفع: {paymentLabel(order.payment_method)}
                  {order.payment_status && order.payment_status !== "unpaid" ? ` — ${payment.label}` : ""}
                </p>
              </div>
            </Panel>
          </div>

          <div className="space-y-4">
            <OrderTracksPanel
              order={order}
              canWrite={data.can_write_orders}
              busy={trackMutation.isPending}
              lastChange={order.last_status_change_at}
              onChange={(track, value) => trackMutation.mutate({ order_id: order.id, track, value, note: "" })}
            />

            <OrderStatusTagPanel order={order} canWrite={canWriteOrders} />

            <OrderAssignmentPanel
              order={order}
              assignees={data.assignees ?? []}
              canWrite={data.can_write_orders}
              busy={assignMutation.isPending}
              onAssign={(memberId) => assignMutation.mutate(memberId)}
            />

            <Panel>
              <PanelHeader title="الدفع" />
              <div className="space-y-2.5 px-4 py-4 sm:px-5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">الطريقة</span>
                  <span className="font-medium text-foreground">{paymentLabel(order.payment_method)}</span>
                </div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">حالة الدفع</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${payment.tone}`}>
                    {payment.label}
                  </span>
                </div>
                {order.paid_at ? (
                  <p className="text-[11px] text-muted-foreground">تم الدفع في {formatDateTime(order.paid_at)}</p>
                ) : null}

                {canWriteOrders ? (
                  order.payment_status === "paid" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      disabled={paymentMutation.isPending}
                      onClick={() => {
                        if (!window.confirm("تسجيل استرجاع المبلغ لهذا الطلب؟")) return;
                        paymentMutation.mutate({ order_id: order.id, payment_status: "refunded" });
                      }}
                    >
                      {paymentMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      تسجيل استرجاع المبلغ
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      {order.payment_method === "online" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          disabled={verifyPayment.isPending}
                          onClick={() => verifyPayment.mutate()}
                        >
                          {verifyPayment.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          التحقق من الدفع الإلكتروني
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        className="w-full"
                        disabled={paymentMutation.isPending}
                        onClick={() => paymentMutation.mutate({ order_id: order.id, payment_status: "paid" })}
                      >
                        {paymentMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        تأكيد استلام الدفع
                      </Button>
                    </div>
                  )
                ) : (
                  <p className="text-[11px] text-muted-foreground">صلاحية العرض فقط — لا يمكنك تعديل حالة الدفع.</p>
                )}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="إجراءات سريعة" />
              <div className="flex flex-wrap gap-2 px-4 py-4 sm:px-5">
                {!canWriteOrders || allowed.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">
                    {canWriteOrders ? "لا توجد إجراءات متاحة لهذه الحالة." : "صلاحية العرض فقط — لا يمكنك تغيير حالة الطلب."}
                  </p>
                ) : (
                  allowed.map((value) => {
                    const destructive = ["cancelled", "refused", "returned"].includes(value);
                    return (
                      <Button
                        key={value}
                        size="sm"
                        variant={destructive ? "outline" : "default"}
                        className={destructive ? "border-red-200 text-red-600 hover:bg-red-50" : ""}
                        disabled={statusMutation.isPending}
                        onClick={() => {
                          if (destructive && !window.confirm(`تأكيد تغيير الحالة إلى «${statusMeta(value).label}»؟`)) return;
                          statusMutation.mutate({ order_id: order.id, status: value, note: "" });
                        }}
                      >
                        {statusMeta(value).label}
                      </Button>
                    );
                  })
                )}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="تغيير الحالة" />
              <div className="space-y-3 px-4 py-4 sm:px-5">
                {!canWriteOrders || allowed.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">
                    {canWriteOrders ? "لا توجد تغييرات متاحة لهذه الحالة." : "صلاحية العرض فقط — لا يمكنك تغيير حالة الطلب."}
                  </p>
                ) : (
                  <>
                    <Select value={nextStatus} onValueChange={setNextStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="الحالة الجديدة" />
                      </SelectTrigger>
                      <SelectContent>
                        {allowed.map((value) => (
                          <SelectItem key={value} value={value}>
                            {ORDER_STATUSES.find((s) => s.value === value)?.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      placeholder="ملاحظة (اختياري)"
                    />
                    <Button
                      className="w-full"
                      disabled={!nextStatus || statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ order_id: order.id, status: nextStatus, note })}
                    >
                      {statusMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      حفظ الحالة
                    </Button>
                  </>
                )}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="التوصيل" description={companies.find((c) => c.id === order.delivery_company_id)?.name || "بدون شركة"} />
              <div className="space-y-3 px-4 py-4 sm:px-5">
                {canWriteDelivery ? (
                  <>
                    <Select value={companyId || order.delivery_company_id || ""} onValueChange={setCompanyId}>
                      <SelectTrigger>
                        <SelectValue placeholder="شركة التوصيل" />
                      </SelectTrigger>
                      <SelectContent>
                        {companies.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="space-y-1.5">
                      <Label className="text-[11px]">رقم التتبع</Label>
                      <Input
                        value={tracking || order.tracking_number || ""}
                        onChange={(e) => setTracking(e.target.value)}
                        placeholder="YL-0000000"
                        dir="ltr"
                      />
                    </div>
                    <Button variant="outline" className="w-full gap-2" onClick={saveDelivery} disabled={deliverySaving}>
                      {deliverySaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                      حفظ معلومات التوصيل
                    </Button>
                  </>
                ) : (
                  <div className="space-y-2 text-[12.5px] text-muted-foreground">
                    <p>شركة التوصيل: {companies.find((company) => company.id === order.delivery_company_id)?.name || "غير محددة"}</p>
                    <p dir="ltr">رقم التتبع: {order.tracking_number || "—"}</p>
                    <p className="text-[11px]">لا تملك صلاحية تعديل معلومات التوصيل.</p>
                  </div>
                )}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="سجل الحالات" />
              <div className="space-y-3 px-4 py-4 sm:px-5">
                {history.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">لا توجد تغييرات مسجلة بعد.</p>
                ) : (
                  history.map((entry) => (
                    <div key={entry.id} className="border-r-2 border-primary/30 pr-3">
                      <p className="text-[12px] font-semibold text-foreground">
                        {entry.track === "confirmation"
                          ? confirmationMeta(entry.to_value || entry.to_status).label
                          : entry.track === "delivery"
                            ? deliveryMeta(entry.to_value || entry.to_status).label
                            : statusMeta(entry.to_status).label}
                        {entry.track === "confirmation" || entry.track === "delivery" ? (
                          <span className="ms-1.5 text-[10px] font-normal text-muted-foreground">
                            ({entry.track === "confirmation" ? "تأكيد" : "توصيل"})
                          </span>
                        ) : null}
                      </p>
                      <p className="text-[10.5px] text-muted-foreground">{formatDateTime(entry.created_date)}</p>
                      {entry.note ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{entry.note}</p> : null}
                    </div>
                  ))
                )}
              </div>
            </Panel>
          </div>
        </div>
      </div>

      <OrderPrintSlip store={store} order={order} items={items} />
    </div>
  );
}