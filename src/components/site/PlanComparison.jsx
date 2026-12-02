import { Check, X } from "lucide-react";
import { PLAN_FEATURES, PLAN_LIMITS, planHasFeature, planLimitText } from "@/lib/plan-features";
import { cn } from "@/lib/utils";

function Cell({ children, highlight }) {
  return (
    <td className={cn("px-3 py-2.5 text-center", highlight && "bg-primary/[0.04]")}>{children}</td>
  );
}

export default function PlanComparison({ plans, billingCycle = "monthly" }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full min-w-[620px] text-[12px]">
        <thead>
          <tr className="border-b border-border bg-paper-2">
            <th className="px-4 py-3 text-start text-[11px] font-semibold text-muted-foreground">المقارنة</th>
            {plans.map((plan) => (
              <th
                key={plan.name}
                className={cn(
                  "px-3 py-3 text-center font-display text-[12.5px] font-semibold",
                  plan.highlighted ? "text-primary" : "text-foreground",
                )}
              >
                {plan.name}
                <span className="num mt-0.5 block text-[10px] font-normal text-muted-foreground">
                  {(plan.trial_days || plan.slug === "trial") ? "مجاناً" : `${Number(billingCycle === "yearly" ? plan.price_yearly : plan.price_monthly ?? plan.price).toLocaleString("fr-DZ")} دج`}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          <tr>
            <td colSpan={plans.length + 1} className="bg-paper-2/70 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              الحدود
            </td>
          </tr>
          {PLAN_LIMITS.map((limit) => (
            <tr key={limit.key}>
              <td className="px-4 py-2.5 text-muted-foreground">{limit.label}</td>
              {plans.map((plan) => {
                const text = planLimitText(plan, limit.key);
                return (
                  <Cell key={plan.name} highlight={plan.highlighted}>
                    <span className={cn("num font-semibold", text === "—" ? "text-line-strong" : "text-foreground")}>
                      {text}
                    </span>
                  </Cell>
                );
              })}
            </tr>
          ))}

          <tr>
            <td colSpan={plans.length + 1} className="bg-paper-2/70 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              الميزات
            </td>
          </tr>
          {PLAN_FEATURES.map((feature) => (
            <tr key={feature.key}>
              <td className="px-4 py-2.5">
                <span className="text-foreground">{feature.label}</span>
                <span className="mt-0.5 block text-[10.5px] text-muted-foreground">{feature.hint}</span>
              </td>
              {plans.map((plan) => (
                <Cell key={plan.name} highlight={plan.highlighted}>
                  {planHasFeature(plan, feature.key) ? (
                    <Check className="mx-auto h-3.5 w-3.5 text-primary" strokeWidth={3} />
                  ) : (
                    <X className="mx-auto h-3.5 w-3.5 text-line-strong" strokeWidth={3} />
                  )}
                </Cell>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}