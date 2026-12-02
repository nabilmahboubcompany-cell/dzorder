import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, X } from "lucide-react";
import DurationToggle from "@/components/site/DurationToggle";
import { COMPARISON_GROUPS, PLAN_CATALOG, durationByMonths, formatPrice, planBySlug, planQuote } from "@/lib/plans";

const SITE_URL = "https://dzorder.base44.app";

export const Route = createFileRoute("/_site/plans/$planSlug")({
  loader: ({ params }) => {
    const plan = planBySlug(params.planSlug);
    if (!plan) throw notFound();
    return plan;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "خطة — DzOrder" }] };
    const title = loaderData.one_time
      ? `${loaderData.name} — ${formatPrice(loaderData.price_monthly)} دج دفعة واحدة | DzOrder`
      : `${loaderData.name} — ${formatPrice(loaderData.price_monthly)} دج شهرياً | DzOrder`;
    const description = `${loaderData.tagline}. ${loaderData.bullets.join("، ")}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${SITE_URL}/plans/${loaderData.slug}` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/plans/${loaderData.slug}` }],
    };
  },
  component: PlanPage,
});

function PlanPage() {
  const plan = Route.useLoaderData();
  const [months, setMonths] = useState(1);
  const oneTime = !!plan.one_time;
  const quote = planQuote(plan.price_monthly, oneTime ? 1 : months);
  const duration = durationByMonths(oneTime ? 1 : months);
  const otherPlans = PLAN_CATALOG.filter((item) => item.slug !== plan.slug && !item.one_time);

  return (
    <div className="bg-background">
      <section className="border-b border-border py-12 lg:py-16">
        <div className="container-page">
          <Link to="/pricing" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5 rotate-180" /> كل الخطط
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">خطة {plan.name}</p>
              <h1 className="mt-3 font-display text-[clamp(2rem,5vw,3.2rem)] font-bold leading-[1.14] tracking-tight text-foreground">
                {plan.name} — {plan.tagline}
              </h1>
              <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
                {plan.custom
                  ? "خطة للمؤسسات التي تحتاج حدوداً أعلى واتفاقية خدمة وتكاملاً مع أنظمتها. أرسل احتياجك ونعود إليك بعرض مكتوب."
                  : "كل ما تحتاجه لاستقبال الطلبات وتأكيدها وتوصيلها، مع حدود واضحة وقابلة للترقية في أي وقت."}
              </p>

              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {plan.bullets.map((item) => (
                  <p key={item} className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2.5">
                    <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                    <span className="text-[12.5px] leading-snug text-foreground">{item}</span>
                  </p>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="rounded-lg border border-border bg-card p-5">
                {oneTime ? (
                  <p className="inline-flex rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-semibold text-primary-foreground">
                    عرض الإطلاق — لأول {plan.seats || 200} بائع
                  </p>
                ) : (
                  <>
                    <p className="text-[12px] font-semibold text-muted-foreground">مدة الدفع</p>
                    <DurationToggle value={months} onChange={setMonths} className="mt-2" />
                  </>
                )}

                <div className="mt-5 flex items-baseline gap-1.5">
                  {plan.from_price ? <span className="text-[12px] text-muted-foreground">من</span> : null}
                  <span className="num font-display text-[38px] font-bold leading-none tracking-tight text-foreground">
                    {formatPrice(oneTime ? plan.price_monthly : quote.monthly)}
                  </span>
                  <span className="text-[12px] text-muted-foreground">{oneTime ? "دج / مرة واحدة" : "دج / شهرياً"}</span>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-border pt-3.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">المدة</span>
                    <span className="font-semibold text-foreground">{oneTime ? "مدى الحياة" : duration.label}</span>
                  </div>
                  {duration.discount > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">الخصم</span>
                      <span className="font-semibold text-primary">−{duration.discount}%</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الإجمالي</span>
                    <span className="num font-semibold text-foreground">{formatPrice(quote.total)} دج</span>
                  </div>
                  {quote.savings > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">التوفير</span>
                      <span className="num font-semibold text-primary">{formatPrice(quote.savings)} دج</span>
                    </div>
                  ) : null}
                </div>

                {plan.custom ? (
                  <Link
                    to="/custom-plan"
                    className="mt-5 flex h-11 items-center justify-center rounded-[10px] bg-primary text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
                  >
                    اطلب عرضاً مخصصاً
                  </Link>
                ) : (
                  <Link
                    to="/checkout/$planSlug"
                    params={{ planSlug: plan.slug }}
                    search={{ months: oneTime ? 1 : months }}
                    className="mt-5 flex h-11 items-center justify-center rounded-[10px] bg-primary text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
                  >
                    {oneTime ? "احجز مقعدك — مدى الحياة" : `اشترك في ${plan.name}`}
                  </Link>
                )}

                <Link
                  to="/register"
                  className="mt-2 flex h-10 items-center justify-center rounded-[10px] border border-line-strong text-[12.5px] font-semibold text-foreground transition-colors hover:bg-paper-2"
                >
                  أو ابدأ تجربة 7 أيام
                </Link>

                <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
                  الأسعار بالدينار الجزائري. لا توجد رسوم إضافية على الطلبات أو التوصيل.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-[20px] font-semibold text-foreground">ما يشمله {plan.name} بالتفصيل</h2>
            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-card">
              {COMPARISON_GROUPS.map((group) => (
                <div key={group.title} className="border-b border-border last:border-b-0">
                  <p className="bg-paper-2 px-4 py-2 text-[11px] font-semibold text-muted-foreground">{group.title}</p>
                  {group.rows.map((row) => {
                    const value = row.value(plan.spec);
                    return (
                      <div key={row.label} className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
                        <span className="text-[12px] text-muted-foreground">{row.label}</span>
                        {value === true ? (
                          <Check className="h-4 w-4 text-primary" strokeWidth={3} />
                        ) : value === false ? (
                          <X className="h-4 w-4 text-line-strong" strokeWidth={3} />
                        ) : (
                          <span className="text-[12px] font-semibold text-foreground">{value}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <h2 className="font-display text-[20px] font-semibold text-foreground">خطط أخرى</h2>
            <div className="mt-4 space-y-2">
              {otherPlans.map((item) => {
                const other = planQuote(item.price_monthly, months);
                return (
                  <Link
                    key={item.slug}
                    to="/plans/$planSlug"
                    params={{ planSlug: item.slug }}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-paper-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-foreground">{item.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.tagline}</span>
                    </span>
                    <span className="num shrink-0 text-[12px] font-bold text-primary">
                      {item.from_price ? "من " : ""}
                      {formatPrice(other.monthly)} دج
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 rounded-lg border border-border bg-accent/40 p-4">
              <p className="text-[12.5px] font-semibold text-accent-foreground">محتاج حجم أكبر؟</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                الخطة المخصصة تبدأ من 29,000 دج شهرياً وتشمل SLA وتكاملات خاصة ومدير حساب.
              </p>
              <Link to="/custom-plan" className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary">
                اطلب عرضاً <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}