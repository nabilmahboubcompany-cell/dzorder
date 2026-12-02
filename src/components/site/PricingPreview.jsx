import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PLAN_LIMITS, planExcluded, planIncluded, planLimitText } from "@/lib/plan-features";
import { PLAN_CATALOG, durationByMonths, formatPrice, planQuote } from "@/lib/plans";
import DurationToggle from "@/components/site/DurationToggle";

export const defaultPlans = PLAN_CATALOG.filter((plan) => !plan.one_time);

const TONES = {
  dark: {
    card: "border-white/10 bg-white/[0.03]",
    active: "border-primary/60 bg-primary/[0.07]",
    name: "text-white",
    muted: "text-rail-muted",
    value: "text-white",
    item: "text-rail-foreground",
    excluded: "text-rail-muted",
    rule: "border-white/10",
    check: "text-primary",
    cross: "text-white/25",
  },
  light: {
    card: "border-border bg-card",
    active: "border-primary/50 bg-accent/40",
    name: "text-foreground",
    muted: "text-muted-foreground",
    value: "text-foreground",
    item: "text-foreground",
    excluded: "text-muted-foreground",
    rule: "border-border",
    check: "text-primary",
    cross: "text-line-strong",
  },
};

export function PlanCard({
  plan,
  compact = false,
  tone = "dark",
  action,
  current = false,
  months = 1,
  billingCycle,
  className,
}) {
  const t = TONES[tone] || TONES.dark;
  const included = planIncluded(plan);
  const excluded = planExcluded(plan);
  const shownIncluded = compact ? included.slice(0, 7) : included;
  const shownExcluded = compact ? excluded.slice(0, 4) : excluded;
  const highlighted = plan.highlighted || current;
  const isTrial = Number(plan.trial_days) > 0 || plan.slug === "trial";
  const effectiveMonths = months || (billingCycle === "yearly" ? 12 : 1);
  const monthlyPrice = Number(plan.price_monthly ?? plan.price ?? 0);
  const quote = planQuote(monthlyPrice, effectiveMonths);
  const bullets = Array.isArray(plan.bullets) ? plan.bullets : null;
  const linkTarget = plan.slug ? { to: "/plans/$planSlug", params: { planSlug: plan.slug } } : null;

  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-lg border p-4 sm:p-5",
        highlighted ? t.active : t.card,
        className,
      )}
    >
      {highlighted ? <span className="absolute inset-x-0 top-0 h-[3px] rounded-t-lg bg-primary" /> : null}

      <div className="flex flex-wrap items-center gap-2">
        <h3 className={cn("font-display text-[16px] font-semibold", t.name)}>{plan.name}</h3>
        {current ? (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[9.5px] font-semibold text-primary-foreground">
            خطتك الحالية
          </span>
        ) : plan.highlighted ? (
          <span className="rounded-full bg-primary px-2 py-0.5 text-[9.5px] font-semibold text-primary-foreground">
            الأكثر اختياراً
          </span>
        ) : null}
      </div>
      <p className={cn("mt-1 text-[11.5px] leading-snug", t.muted)}>{plan.tagline || plan.description || ""}</p>

      <div className="mt-4 flex items-baseline gap-1.5">
        {isTrial ? (
          <>
            <span className={cn("num font-display text-[34px] font-bold leading-none tracking-tight", t.value)}>0</span>
            <span className={cn("text-[11px]", t.muted)}>دج / {plan.trial_days || 7} أيام</span>
          </>
        ) : (
          <>
            {plan.from_price ? <span className={cn("text-[12px]", t.muted)}>من</span> : null}
            <span className={cn("num font-display text-[34px] font-bold leading-none tracking-tight", t.value)}>
              {formatPrice(quote.monthly)}
            </span>
            <span className={cn("text-[11px]", t.muted)}>دج / شهرياً</span>
          </>
        )}
      </div>

      {!isTrial && effectiveMonths > 1 ? (
        <p className={cn("mt-1.5 text-[10.5px]", t.muted)}>
          إجمالي {formatPrice(quote.total)} دج لـ {durationByMonths(effectiveMonths).label}
          {quote.savings > 0 ? ` — توفير ${formatPrice(quote.savings)} دج` : ""}
        </p>
      ) : null}

      {bullets ? (
        <div className={cn("mt-4 space-y-1.5 border-t pt-3.5", t.rule)}>
          {bullets.map((item) => (
            <p key={item} className="flex items-start gap-1.5">
              <Check className={cn("mt-[3px] h-3 w-3 shrink-0", t.check)} strokeWidth={3} />
              <span className={cn("text-[11.5px] leading-snug", t.item)}>{item}</span>
            </p>
          ))}
        </div>
      ) : (
        <>
          <div className={cn("mt-4 space-y-1.5 border-t pt-3.5", t.rule)}>
            <p className={cn("mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em]", t.muted)}>الحدود</p>
            {PLAN_LIMITS.map((limit) => {
              const text = planLimitText(plan, limit.key);
              return (
                <div key={limit.key} className="flex items-baseline justify-between gap-2">
                  <span className={cn("text-[11px]", t.muted)}>{limit.label}</span>
                  <span className={cn("num text-[11.5px] font-semibold", text === "—" ? t.cross : t.value)}>
                    {text}
                    {text !== "—" && text !== "بلا حد" ? (
                      <span className={cn("ms-1 text-[9.5px] font-normal", t.muted)}>{limit.unit}</span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>

          <div className={cn("mt-4 space-y-1.5 border-t pt-3.5", t.rule)}>
            <p className={cn("mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em]", t.muted)}>مشمول</p>
            {shownIncluded.map((feature) => (
              <p key={feature.key} className="flex items-start gap-1.5">
                <Check className={cn("mt-[3px] h-3 w-3 shrink-0", t.check)} strokeWidth={3} />
                <span className={cn("text-[11.5px] leading-snug", t.item)}>{feature.label}</span>
              </p>
            ))}
            {compact && included.length > shownIncluded.length ? (
              <p className={cn("ps-4 text-[10.5px]", t.muted)}>+ {included.length - shownIncluded.length} ميزة أخرى</p>
            ) : null}
          </div>

          {excluded.length ? (
            <div className={cn("mt-3.5 space-y-1.5 border-t pt-3.5", t.rule)}>
              <p className={cn("mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em]", t.muted)}>غير مشمول</p>
              {shownExcluded.map((feature) => (
                <p key={feature.key} className="flex items-start gap-1.5">
                  <X className={cn("mt-[3px] h-3 w-3 shrink-0", t.cross)} strokeWidth={3} />
                  <span className={cn("text-[11.5px] leading-snug", t.excluded)}>{feature.label}</span>
                </p>
              ))}
              {compact && excluded.length > shownExcluded.length ? (
                <p className={cn("ps-4 text-[10.5px]", t.muted)}>+ {excluded.length - shownExcluded.length} أخرى</p>
              ) : null}
            </div>
          ) : null}
        </>
      )}

      <div className="mt-auto pt-4">
        {action ||
          (linkTarget ? (
            <Link
              {...linkTarget}
              className={cn(
                "flex h-9 items-center justify-center rounded-md text-[12px] font-semibold transition-colors",
                plan.highlighted
                  ? "bg-primary text-primary-foreground hover:bg-brand-600"
                  : tone === "dark"
                    ? "border border-white/20 text-white hover:bg-white/10"
                    : "border border-line-strong text-foreground hover:bg-paper-2",
              )}
            >
              تفاصيل الخطة
            </Link>
          ) : (
            <Link
              to="/register"
              className="flex h-9 items-center justify-center rounded-md border border-line-strong text-[12px] font-semibold text-foreground hover:bg-paper-2"
            >
              ابدأ الآن
            </Link>
          ))}
      </div>
    </div>
  );
}

export function PricingPreview({ plans = PLAN_CATALOG }) {
  const [months, setMonths] = useState(1);
  return (
    <section id="pricing" className="scroll-mt-20 bg-rail py-20 text-white lg:py-28">
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">الأسعار</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight">
              خطط واضحة، وكل خطة تقول واش فيها
            </h2>
            <p className="mt-4 text-[14px] leading-relaxed text-rail-muted">
              ابدأ بتجربة 7 أيام بكل الميزات بلا بطاقة، أو اختر خطتك الآن. الدفع المسبق يوفّر حتى 20%.
            </p>
          </div>
          <DurationToggle value={months} onChange={setMonths} tone="dark" />
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <PlanCard key={plan.slug || plan.name} plan={plan} tone="dark" compact months={months} />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/pricing"
            className="inline-flex h-10 items-center rounded-[10px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
          >
            قارن كل الميزات
          </Link>
          <Link
            to="/register"
            className="inline-flex h-10 items-center rounded-[10px] border border-white/20 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-white/10"
          >
            ابدأ تجربة 7 أيام
          </Link>
        </div>
      </div>
    </section>
  );
}