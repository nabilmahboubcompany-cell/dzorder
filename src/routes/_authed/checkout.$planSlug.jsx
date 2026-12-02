import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Banknote, Check, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { getCheckoutPlan } from "@/lib/payments-fns";
import { planBySlug, planQuote } from "@/lib/plans";
import DurationToggle from "@/components/site/DurationToggle";
import Logo from "@/components/brand/Logo";
import ActivationDialog from "@/components/billing/ActivationDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/checkout/$planSlug")({
  ssr: false,
  validateSearch: (search) => ({
    months: [1, 3, 6, 12].includes(Number(search.months)) ? Number(search.months) : undefined,
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { planSlug } = Route.useParams();
  const search = Route.useSearch();
  const [months, setMonths] = useState(search.months || 1);
  const [dialogMode, setDialogMode] = useState(null);

  const catalogPlan = planBySlug(planSlug);
  const fetchPlan = useServerFn(getCheckoutPlan);
  const { data, isLoading } = useQuery({
    queryKey: ["checkout-plan", planSlug],
    queryFn: () => fetchPlan({ data: { slug: planSlug } }),
  });

  const oneTime = !!catalogPlan?.one_time;
  const quote = planQuote(data?.plan?.price_monthly ?? catalogPlan?.price_monthly ?? 0, oneTime ? 1 : months);

  if (!catalogPlan) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">الخطة غير موجودة</h1>
        <Link to="/pricing" className="mt-4 inline-flex text-[13px] font-semibold text-primary">
          كل الخطط
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container-page flex h-16 items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/pricing" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5 rotate-180" /> رجوع للأسعار
          </Link>
        </div>
      </header>

      <main className="container-page py-10 lg:py-14">
        <h1 className="font-display text-[clamp(1.7rem,3.6vw,2.4rem)] font-bold tracking-tight text-foreground">
          إتمام الاشتراك — {catalogPlan.name}
        </h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          {oneTime
            ? "دفعة واحدة، واشتراكك مدى الحياة بلا تجديد ولا تاريخ انتهاء — بلا تجربة 7 أيام: الدفع يفعّل اشتراكك مباشرة."
            : "اختر مدة الدفع وأكمل. إذا كنت في التجربة، يبدأ اشتراكك فوراً وتُلغى مدة التجربة المتبقية."}
        </p>

        {isLoading ? (
          <div className="mt-8 grid gap-4 lg:grid-cols-12">
            <div className="shimmer h-[260px] rounded-lg lg:col-span-7" />
            <div className="shimmer h-[260px] rounded-lg lg:col-span-5" />
          </div>
        ) : !data?.plan ? (
          <div className="mt-8 rounded-lg border border-border bg-card p-6">
            <p className="text-[13px] font-semibold text-foreground">هذه الخطة غير متاحة للشراء المباشر</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              إن كانت خطة مخصصة، أرسل احتياجك ونعود إليك بعرض مكتوب.
            </p>
            <Link
              to="/custom-plan"
              className="mt-3 inline-flex h-9 items-center rounded-md bg-primary px-4 text-[12px] font-semibold text-primary-foreground"
            >
              اطلب عرضاً مخصصاً
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 lg:grid-cols-12">
            <section className="lg:col-span-7">
              <div className="rounded-lg border border-border bg-card p-5">
                {oneTime ? (
                  <div className="rounded-md border border-primary/25 bg-accent px-3 py-2 text-[12px] font-semibold text-foreground">
                    دفعة واحدة — مدى الحياة، بلا تجديد ولا رسوم شهرية
                  </div>
                ) : (
                  <>
                    <p className="text-[12px] font-semibold text-muted-foreground">مدة الدفع</p>
                    <DurationToggle value={months} onChange={setMonths} className="mt-2" />
                  </>
                )}

                <div className="mt-5 space-y-2 border-t border-border pt-4">
                  {catalogPlan.bullets.map((item) => (
                    <p key={item} className="flex items-start gap-2">
                      <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                      <span className="text-[12.5px] leading-snug text-foreground">{item}</span>
                    </p>
                  ))}
                </div>
              </div>

              <div className="mt-3 rounded-lg border border-border bg-paper-2 p-4 text-[11.5px] leading-relaxed text-muted-foreground">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> ماذا يحدث بعد الدفع؟
                </p>
                <p className="mt-1">
                  تُفعَّل خطتك مباشرة على متجر «{data.store?.name || "—"}»، ويبدأ عدّاد الطلبات من جديد، وتظهر الفاتورة
                  في سجل مدفوعاتك.
                </p>
              </div>

              {!data.store ? (
                <div className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50 p-4 text-[12px] leading-relaxed text-amber-900">
                  ليس لديك متجر بعد. أنشئ متجرك أولاً ثم أكمل الاشتراك.
                  <Link
                    to="/onboarding"
                    search={{ next: `/checkout/${planSlug}` }}
                    className="ms-2 font-semibold underline"
                  >
                    إنشاء متجر
                  </Link>
                </div>
              ) : null}
            </section>

            <aside className="lg:col-span-5">
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-[15px] font-semibold text-foreground">ملخص الطلب</h2>
                <div className="mt-4 space-y-1.5 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الخطة</span>
                    <span className="font-semibold text-foreground">{data.plan.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">المدة</span>
                    <span className="font-semibold text-foreground">{oneTime ? "مدى الحياة" : quote.label}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{oneTime ? "السعر" : "السعر الشهري"}</span>
                    <span className="num font-semibold text-foreground">{quote.base_monthly.toLocaleString("en-US")} دج</span>
                  </div>
                  {quote.discount > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">الخصم</span>
                      <span className="font-semibold text-primary">−{quote.discount}%</span>
                    </div>
                  ) : null}
                  {quote.savings > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">التوفير</span>
                      <span className="num font-semibold text-primary">{quote.savings.toLocaleString("en-US")} دج</span>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4">
                  <span className="text-[12px] text-muted-foreground">الإجمالي</span>
                  <span className="num font-display text-[26px] font-bold text-foreground">
                    {quote.total.toLocaleString("en-US")} <span className="text-[12px] font-medium text-muted-foreground">دج</span>
                  </span>
                </div>

                <Button
                  className="mt-4 w-full gap-2"
                  disabled={!data.store}
                  onClick={() => setDialogMode(data.online_enabled ? "online" : "manual")}
                >
                  {data.online_enabled ? <CreditCard className="h-4 w-4" /> : <Banknote className="h-4 w-4" />}
                  {data.online_enabled ? "الدفع بالبطاقة" : "طلب تفعيل"}
                </Button>
                <Button
                  variant="outline"
                  className="mt-2 w-full gap-2"
                  disabled={!data.store}
                  onClick={() => setDialogMode("manual")}
                >
                  <Banknote className="h-4 w-4" /> تحويل يدوي / CCP
                </Button>

                <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
                  الدفع الإلكتروني متاح عبر SlickPay (CIB / الذهبية) عندما يكون مفعّلاً على المنصة. الدفع اليدوي يُراجع
                  من الإدارة بعد إرسال إثبات التحويل.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>

      <ActivationDialog
        plan={data?.plan ? { ...data.plan } : null}
        months={months}
        oneTime={oneTime}
        initialMode={dialogMode}
        billingInfo={{ online_enabled: data?.online_enabled, whatsapp: data?.whatsapp, brand: data?.brand }}
        storeName={data?.store?.name}
        onClose={() => setDialogMode(null)}
        onDone={() => setDialogMode(null)}
      />
    </div>
  );
}