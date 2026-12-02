import { Fragment } from "react";
import { Check, X } from "lucide-react";
import { COMPARISON_GROUPS, PLAN_CATALOG, formatPrice, planQuote } from "@/lib/plans";
import { cn } from "@/lib/utils";

function Cell({ value }) {
  if (value === true) return <Check className="mx-auto h-4 w-4 text-primary" strokeWidth={3} />;
  if (value === false) return <X className="mx-auto h-4 w-4 text-line-strong" strokeWidth={3} />;
  return <span className="text-[11.5px] leading-snug text-foreground">{value}</span>;
}

/** Feature-by-feature table across the four plans, priced for the chosen duration. */
export default function PricingComparison({ months = 1, plans = PLAN_CATALOG.filter((plan) => !plan.one_time) }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full min-w-[720px] border-collapse text-start">
        <thead>
          <tr className="border-b border-border bg-paper-2">
            <th className="w-[30%] px-4 py-3 text-start text-[11px] font-semibold text-muted-foreground">الميزة</th>
            {plans.map((plan) => {
              const quote = planQuote(plan.price_monthly, months);
              return (
                <th key={plan.slug} className="px-3 py-3 text-center">
                  <span className="block font-display text-[13px] font-semibold text-foreground">{plan.name}</span>
                  <span className="num mt-1 block text-[12px] font-bold text-primary">
                    {plan.from_price ? "من " : ""}
                    {formatPrice(quote.monthly)} دج
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    {months > 1 ? `${formatPrice(quote.total)} دج / ${quote.label}` : "شهرياً"}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {COMPARISON_GROUPS.map((group) => (
            <Fragment key={group.title}>
              <tr className="border-y border-border bg-accent/30">
                <td colSpan={plans.length + 1} className="px-4 py-2 text-[11px] font-semibold text-accent-foreground">
                  {group.title}
                </td>
              </tr>
              {group.rows.map((row) => (
                <tr key={`${group.title}-${row.label}`} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-2.5 text-[12px] text-muted-foreground">{row.label}</td>
                  {plans.map((plan) => (
                    <td key={plan.slug} className={cn("px-3 py-2.5 text-center", plan.highlighted && "bg-accent/20")}>
                      <Cell value={row.value(plan.spec)} />
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}