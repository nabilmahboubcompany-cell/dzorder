import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getBillingInfo, getSellerBillingData } from "@/lib/payments-fns";
import { subscriptionBlocked } from "@/lib/subscription";
import { formatDate } from "@/lib/constants";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { PlanCard } from "@/components/site/PricingPreview";
import DurationToggle from "@/components/site/DurationToggle";
import ActivationDialog from "@/components/billing/ActivationDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/choose-plan")({
  ssr: false,
  component: ChoosePlanPage,
});

// The screen a seller lands on when the trial ends: every plan, one duration
// switch, and the same two payment paths as the billing page.
function ChoosePlanPage() {
  const { data: workspace } = useWorkspace();
  const queryClient = useQueryClient();
  const [months, setMonths] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const fetchBillingData = useServerFn(getSellerBillingData);
  const { data: billingData, isLoading } = useQuery({
    queryKey: ["seller-billing-data", workspace?.store?.id],
    enabled: !!workspace?.store?.id,
    queryFn: () => fetchBillingData({ data: {} }),
  });
  const { data: billingInfo } = useQuery({ queryKey: ["billing-info"], queryFn: () => getBillingInfo() });

  const subscription = workspace?.subscription;
  const currentPlan = workspace?.plan;
  const plans = billingData?.plans ?? [];
  const trialDays =
    subscription?.status === "trial" && subscription?.trial_ends_at
      ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / 86400000))
      : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="container-page py-8">
        <Link to="/billing" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowRight className="h-3.5 w-3.5" /> رجوع للاشتراك
        </Link>

        <PageHeader
          title="اختر خطتك"
          description="فعّل اشتراكك بالبطاقة أو بالتحويل اليدوي. تُفعَّل خطتك فور تأكيد الدفع وتصدر فاتورتك تلقائياً."
          action={<DurationToggle value={months} onChange={setMonths} />}
        />

        {trialDays !== null || subscriptionBlocked(subscription) ? (
          <div className="mb-4 rounded-lg border border-amber-300/60 bg-amber-50 p-4 text-[12.5px] leading-relaxed text-amber-900">
            {trialDays !== null && trialDays > 0
              ? `باقي ${trialDays} أيام من التجربة المجانية. إذا اخترت الآن تبدأ خطتك فوراً.`
              : "انتهت فترة التجربة. الطلبات تبقى تصل لكن أرقام الزبائن مخفية حتى تختار خطة."}
            {subscription?.current_period_end ? (
              <span className="block text-[11.5px] text-amber-800">
                الاشتراك الحالي ينتهي في {formatDate(subscription.current_period_end)}.
              </span>
            ) : null}
          </div>
        ) : null}

        {!workspace?.store ? (
          <Panel className="p-6">
            <p className="text-[13px] font-semibold text-foreground">أنشئ متجرك أولاً</p>
            <p className="mt-1 text-[12px] text-muted-foreground">الاشتراك مرتبط بمتجر. أنشئ متجرك ثم اختر خطتك.</p>
            <Button className="mt-3" asChild>
              <Link to="/onboarding">إنشاء متجر</Link>
            </Button>
          </Panel>
        ) : isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="shimmer h-[320px] rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((item) => {
              const isCurrent = item.id === subscription?.plan_id && subscription?.status === "active";
              return (
                <PlanCard
                  key={item.id}
                  plan={item}
                  months={months}
                  tone="light"
                  current={isCurrent}
                  action={
                    <Button
                      className="h-9 w-full rounded-md text-[12px] font-semibold"
                      variant={isCurrent ? "outline" : "default"}
                      disabled={isCurrent || item.price_monthly === 0}
                      onClick={() => setSelectedPlan(item)}
                    >
                      {isCurrent ? "خطتك الحالية" : item.price_monthly === 0 ? "مجانية" : "اختيار الخطة"}
                    </Button>
                  }
                />
              );
            })}
          </div>
        )}

        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> الدفع بالبطاقة يتم على صفحة SlickPay، ولا تُخزَّن بيانات
          بطاقتك في المنصة.
        </p>
      </div>

      <ActivationDialog
        plan={selectedPlan}
        billingInfo={billingInfo}
        storeName={workspace?.store?.name}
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