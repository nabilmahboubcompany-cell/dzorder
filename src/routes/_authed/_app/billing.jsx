import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, FileText, MessageCircle, ShieldAlert } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import {
  getBillingInfo,
  getSellerBillingData,
  schedulePlanChange,
  verifySubscriptionPayment,
} from "@/lib/payments-fns";
import SubscriptionActions from "@/components/billing/SubscriptionActions";
import { subscriptionBlocked, whatsappNumber } from "@/lib/subscription";
import { PLAN_STATUS_LABELS, formatDate, formatMoney } from "@/lib/constants";
import { PageHeader, Panel, PanelHeader, StatCard } from "@/components/dashboard/ui";
import { PlanCard } from "@/components/site/PricingPreview";
import { Button } from "@/components/ui/button";
import ActivationDialog from "@/components/billing/ActivationDialog";
import DurationToggle from "@/components/site/DurationToggle";

export const Route = createFileRoute("/_authed/_app/billing")({
  validateSearch: (search) => ({ verify: typeof search.verify === "string" ? search.verify : undefined }),
  component: BillingPage,
});

const paymentStatus = { pending: "بانتظار المراجعة", approved: "مقبول", rejected: "مرفوض" };

const statusChip = {
  approved: "bg-accent text-accent-foreground",
  rejected: "bg-destructive/10 text-destructive",
  pending: "bg-amber-50 text-amber-700",
};

function BillingPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const subscription = workspace?.subscription;
  const plan = workspace?.plan;
  const queryClient = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [months, setMonths] = useState(1);
  const [verifyState, setVerifyState] = useState(null);
  const [checking, setChecking] = useState(false);
  const { verify } = Route.useSearch();
  const verifyPayment = useServerFn(verifySubscriptionPayment);
  const scheduleChange = useServerFn(schedulePlanChange);
  const fetchBillingData = useServerFn(getSellerBillingData);

  const { data: billingInfo } = useQuery({
    queryKey: ["billing-info"],
    queryFn: () => getBillingInfo(),
  });

  const checkPayment = async (paymentId) => {
    setChecking(true);
    try {
      const result = await verifyPayment({ data: { payment_id: paymentId } });
      if (!result) {
        setVerifyState({ status: "missing" });
        return;
      }
      if (result.status === "approved") {
        setVerifyState({ status: "approved", payment_id: paymentId, ...result });
        toast.success("تم استلام الدفع وتفعيل اشتراكك");
        queryClient.invalidateQueries();
      } else {
        setVerifyState({ status: "pending", payment_id: paymentId, ...result });
      }
    } catch (error) {
      setVerifyState({ status: "failed", message: error?.message || "" });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!verify) return;
    let cancelled = false;
    setChecking(true);
    verifyPayment({ data: { payment_id: verify } })
      .then((result) => {
        if (cancelled || !result) return;
        if (result.status === "approved") {
          setVerifyState({ status: "approved", payment_id: verify, ...result });
          toast.success("تم استلام الدفع وتفعيل اشتراكك");
          queryClient.invalidateQueries();
        } else {
          setVerifyState({ status: "pending", payment_id: verify, ...result });
        }
      })
      .catch((error) => setVerifyState({ status: "failed", message: error?.message || "" }))
      .finally(() => {
        if (!cancelled) {
          setChecking(false);
          window.history.replaceState({}, "", "/billing");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [verify]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data: billingData } = useQuery({
    queryKey: ["seller-billing-data", store?.id],
    enabled: !!store?.id,
    queryFn: () => fetchBillingData({ data: {} }),
  });
  const plans = billingData?.plans ?? [];
  const payments = billingData?.payments ?? [];
  const productCount = billingData?.product_count ?? 0;

  const ordersLimit = plan?.max_orders_per_month ?? 0;
  const productsLimit = plan?.max_products ?? 0;
  const waNumber = whatsappNumber(billingInfo?.whatsapp);
  const waMessage = encodeURIComponent(
    `مرحباً، أريد تفعيل حسابي في ${billingInfo?.brand || "DzOrder"}${store?.name ? ` — متجر ${store.name}` : ""}.`,
  );
  const waLink = waNumber ? `https://wa.me/${waNumber}?text=${waMessage}` : "";
  const inactive = !["active", "trial"].includes(subscription?.status || "") || subscriptionBlocked(subscription);

  const ordersUsed = Number(subscription?.orders_used) || 0;
  const quotaPercent = ordersLimit > 0 ? Math.min(100, Math.round((ordersUsed / ordersLimit) * 100)) : 0;
  const quotaWarn = ordersLimit > 0 && quotaPercent >= 80 && ordersUsed < ordersLimit;
  const quotaOver = ordersLimit > 0 && ordersUsed >= ordersLimit;
  const trialDaysLeft =
    subscription?.status === "trial" && subscription?.trial_ends_at
      ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / 86400000))
      : null;

  return (
    <div>
      <PageHeader title="الاشتراك والفواتير" description="خطتك الحالية، حدودها، واستهلاكك الشهري" />

      {verifyState ? (
        <div
          className={`mb-4 flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${
            verifyState.status === "approved"
              ? "border-primary/30 bg-accent"
              : "border-amber-300/60 bg-amber-50"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {verifyState.status === "approved" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div>
              <p className={`text-[13px] font-semibold ${verifyState.status === "approved" ? "text-foreground" : "text-amber-900"}`}>
                {verifyState.status === "approved"
                  ? "تم تأكيد الدفع وتفعيل اشتراكك"
                  : verifyState.status === "pending"
                    ? "لم يؤكد البنك الدفع بعد"
                    : "لم يكتمل التحقق من الدفع"}
              </p>
              <p className={`mt-0.5 text-[11.5px] leading-5 ${verifyState.status === "approved" ? "text-muted-foreground" : "text-amber-800"}`}>
                {verifyState.status === "approved"
                  ? `خطة «${verifyState.plan_name || subscription?.plan_name || ""}» فعالة الآن${verifyState.invoice_number ? ` — فاتورة ${verifyState.invoice_number}` : ""}.`
                  : verifyState.status === "pending"
                    ? "إذا ألغيت الدفع أو رفضت البطاقة، أعد المحاولة أو استخدم التحويل اليدوي مع إثبات."
                    : verifyState.message || "تعذر الوصول لبوابة الدفع. أعد المحاولة بعد قليل."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {verifyState.status === "approved" && verifyState.payment_id ? (
              <Button size="sm" variant="outline" className="gap-1.5 rounded-md" asChild>
                <Link to="/invoice/$paymentId" params={{ paymentId: verifyState.payment_id }}>
                  <FileText className="h-3.5 w-3.5" /> عرض الفاتورة
                </Link>
              </Button>
            ) : (
              <>
                {verifyState.payment_id ? (
                  <Button
                    size="sm"
                    className="rounded-md"
                    disabled={checking}
                    onClick={() => checkPayment(verifyState.payment_id)}
                  >
                    {checking ? "جارٍ التحقق…" : "إعادة المحاولة"}
                  </Button>
                ) : null}
                <Button size="sm" variant="outline" className="rounded-md" asChild>
                  <Link to="/choose-plan">اختيار طريقة أخرى</Link>
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" className="rounded-md" onClick={() => setVerifyState(null)}>
              إخفاء
            </Button>
          </div>
        </div>
      ) : null}

      {inactive ? (
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-amber-300/60 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="text-[13px] font-semibold text-amber-900">
                {subscription?.status === "pending" ? "حسابك بانتظار التفعيل" : "حسابك غير مفعّل بعد"}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-5 text-amber-800">
                {subscription?.status === "pending"
                  ? "استلمنا طلب الاشتراك، وسيتم التحقق منه وتفعيل حسابك من طرف الإدارة."
                  : subscription?.status === "trial"
                    ? `أنت في الفترة التجريبية حتى ${formatDate(subscription?.trial_ends_at)}. اختر خطة لتفعيل حسابك نهائياً.`
                    : "انتهى اشتراكك. اختر خطة لتفعيل حسابك ومتابعة استقبال الطلبات."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="rounded-md bg-primary text-primary-foreground hover:bg-brand-600"
              onClick={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
            >
              اختر خطة
            </Button>
            {waLink ? (
              <Button size="sm" variant="outline" className="gap-1.5 rounded-md border-amber-300 text-amber-900 hover:bg-amber-100" asChild>
                <a href={waLink} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" /> واتساب
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {trialDaysLeft !== null || quotaWarn || quotaOver ? (
        <div className="mb-4 grid gap-2">
          {trialDaysLeft !== null ? (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] text-foreground">
                باقي <span className="num font-semibold">{trialDaysLeft}</span> أيام من التجربة المجانية.
                {trialDaysLeft === 0 ? " التجربة انتهت والطلبات تبقى تصل، لكن أرقام الزبائن مخفية." : ""}
              </p>
              <Button
                size="sm"
                className="rounded-md bg-primary text-primary-foreground hover:bg-brand-600"
                asChild
              >
                <Link to="/choose-plan">اختر خطة</Link>
              </Button>
            </div>
          ) : null}

          {quotaOver ? (
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] leading-relaxed text-destructive">
                تجاوزت حد الطلبات ({ordersUsed}/{ordersLimit}). الطلبات الجديدة تبقى تصل، لكن رقم الزبون يظهر مخفياً حتى
                ترتقي الخطة.
              </p>
              <Button
                size="sm"
                className="rounded-md bg-primary text-primary-foreground hover:bg-brand-600"
                onClick={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
              >
                ترقية الآن
              </Button>
            </div>
          ) : quotaWarn ? (
            <div className="flex flex-col gap-2 rounded-lg border border-amber-300/60 bg-amber-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12.5px] leading-relaxed text-amber-900">
                استهلكت {quotaPercent}% من حد الطلبات ({ordersUsed}/{ordersLimit}). عند تجاوز الحد تبقى الطلبات تصل لكن
                رقم الزبون يُخفى.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-md border-amber-300 text-amber-900 hover:bg-amber-100"
                onClick={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
              >
                مقارنة الخطط
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="الخطة الحالية" value={subscription?.plan_name || store?.plan_name || "—"} />
        <StatCard label="حالة الاشتراك" value={PLAN_STATUS_LABELS[subscription?.status] || "—"} />
        <StatCard
          label="الطلبات هذا الشهر"
          value={`${ordersUsed}${ordersLimit ? ` / ${ordersLimit}` : ""}`}
          hint={ordersLimit ? `${quotaPercent}% من الحد` : "غير محدود"}
        />
        <StatCard
          label="المنتجات"
          value={`${productCount}${productsLimit ? ` / ${productsLimit}` : ""}`}
          hint={productsLimit ? "" : "غير محدود"}
        />
      </div>

      <Panel className="mt-4">
        <PanelHeader title="تفاصيل الاشتراك" />
        <div className="grid gap-3 p-4 text-[12.5px] sm:grid-cols-4 sm:p-5">
          <div>
            <p className="text-[11px] text-muted-foreground">نهاية التجربة</p>
            <p className="mt-0.5 font-medium text-foreground">{formatDate(subscription?.trial_ends_at)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">تاريخ التجديد</p>
            <p className="mt-0.5 font-medium text-foreground">
              {subscription?.status === "active" && !subscription?.current_period_end
                ? "مدى الحياة"
                : formatDate(subscription?.current_period_end)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">دورة الفوترة</p>
            <p className="mt-0.5 font-medium text-foreground">{subscription?.billing_cycle === "yearly" ? "سنوي — 12 شهراً" : subscription?.billing_cycle === "monthly" ? "شهري" : "تجربة مجانية"}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">التغيير المجدول</p>
            <p className="mt-0.5 font-medium text-foreground">{subscription?.requested_plan_name || "لا يوجد"}</p>
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[12px] font-medium text-foreground">
              {subscription?.status === "active" && !subscription?.current_period_end
                ? "اشتراك مدى الحياة — لا تجديد ولا رسوم شهرية"
                : subscription?.cancel_at_period_end
                  ? `التجديد ملغى — يبقى الاشتراك حتى ${formatDate(subscription?.current_period_end)}`
                  : "التجديد التلقائي مفعّل"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              الإلغاء لا يوقف الوصول قبل نهاية المدة المدفوعة، ويمكنك استئنافه في أي وقت.
            </p>
          </div>
          <SubscriptionActions
            subscription={billingData?.subscription || subscription}
            onChanged={() => queryClient.invalidateQueries()}
            onRenew={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
          />
        </div>
      </Panel>

      <div id="plans" className="mb-3 mt-6 flex scroll-mt-20 flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-foreground">خطط الاشتراك</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">كل خطة بحدودها، بما هو مشمول وما هو غير مشمول</p>
        </div>
        <DurationToggle value={months} onChange={setMonths} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((item) => {
          const isCurrent = item.id === subscription?.plan_id;
          return (
            <PlanCard
              key={item.id}
              plan={item}
              months={months}
              tone="light"
              compact
              current={isCurrent}
              action={
                <Button
                  className="h-9 w-full rounded-md text-[12px] font-semibold"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={isCurrent || item.price_monthly === 0}
                  onClick={async () => {
                    const cheaper = item.price_monthly < (plan?.price_monthly || 0);
                    if (cheaper && subscription?.status === "active") {
                      try {
                        await scheduleChange({ data: { plan_id: item.id } });
                        toast.success(`سيُطبَّق تخفيض «${item.name}» في تاريخ التجديد`);
                        queryClient.invalidateQueries();
                      } catch (error) {
                        toast.error(error?.message || "تعذر جدولة التخفيض");
                      }
                      return;
                    }
                    setSelectedPlan(item);
                  }}
                >
                  {isCurrent
                    ? "خطتك الحالية"
                    : item.price_monthly === 0
                      ? "مجانية"
                      : item.price_monthly < (plan?.price_monthly || 0)
                        ? subscription?.status === "active"
                          ? "تخفيض عند التجديد"
                          : "تخفيض الخطة"
                        : "ترقية"}
                </Button>
              }
            />
          );
        })}
      </div>

      <Panel className="mt-6">
        <PanelHeader title="سجل المدفوعات والفواتير" description={`${payments.length} عملية`} />
        {payments.length === 0 ? (
          <p className="px-4 py-6 text-[12.5px] text-muted-foreground sm:px-5">لا توجد مدفوعات مسجلة.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-paper-2 text-[11px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium">التاريخ</th>
                  <th className="px-4 py-2.5 text-start font-medium">الخطة</th>
                  <th className="px-4 py-2.5 text-start font-medium">المبلغ</th>
                  <th className="px-4 py-2.5 text-start font-medium">طريقة الدفع</th>
                  <th className="px-4 py-2.5 text-start font-medium">الفاتورة</th>
                  <th className="px-4 py-2.5 text-start font-medium">الحالة</th>
                  <th className="px-4 py-2.5 text-start font-medium">ملاحظة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{formatDate(payment.created_date)}</td>
                    <td className="px-4 py-2.5 text-foreground">{payment.plan_name}</td>
                    <td className="num px-4 py-2.5 font-semibold text-foreground">{formatMoney(payment.amount)}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{payment.method}</td>
                    <td className="px-4 py-2.5">
                      {payment.invoice_number ? (
                        <Link
                          to="/invoice/$paymentId"
                          params={{ paymentId: payment.id }}
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                        >
                          <FileText className="h-3 w-3" /> {payment.invoice_number}
                        </Link>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${statusChip[payment.status] || statusChip.pending}`}>
                        {paymentStatus[payment.status]}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{payment.review_note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ActivationDialog
        plan={selectedPlan}
        billingInfo={billingInfo}
        storeName={store?.name}
        months={months}
        onClose={() => setSelectedPlan(null)}
        onDone={() => {
          queryClient.invalidateQueries();
          setSelectedPlan(null);
        }}
      />
    </div>
  );
}