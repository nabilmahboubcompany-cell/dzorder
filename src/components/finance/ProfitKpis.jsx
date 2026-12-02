import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatMoney, formatNumber } from "@/lib/constants";
import KpiRow from "@/components/dashboard/KpiRow";
import { cn } from "@/lib/utils";

const signed = (value) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatMoney(Math.abs(value))}`;

function Delta({ value, suffix = "%" }) {
  if (!value) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
        <Minus className="h-3 w-3" /> بلا تغيير
      </span>
    );
  }
  const up = value > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold",
        up ? "text-accent-foreground" : "text-destructive",
      )}
    >
      <Icon className="h-3 w-3" />
      {up ? "+" : "−"}
      {Math.abs(value)}
      {suffix}
    </span>
  );
}

export default function ProfitKpis({ profit, comparison, funnel, adCostPerDelivered, deliveredCount }) {
  return (
    <>
      <KpiRow
        items={[
          { label: "المحصّل", value: formatMoney(profit.collected), hint: `${formatNumber(deliveredCount)} طلب مسلّم` },
          { label: "الربح الصافي", value: formatMoney(profit.netProfit), hint: `هامش ${profit.margin}%` },
          { label: "تكلفة الإعلان/طلب", value: formatMoney(adCostPerDelivered), hint: `إعلانات ${formatMoney(profit.adSpend)}` },
          {
            label: "نسبة التأكيد",
            value: `${funnel.confirmationRate}%`,
            hint: `توصيل ${funnel.deliveryRate}% · رفض ${funnel.rejectRate}%`,
          },
        ]}
      />

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "الربح مقابل الفترة السابقة", value: signed(comparison.netProfit), delta: comparison.netProfitPct },
          { label: "المحصّل مقابل السابق", value: signed(comparison.collected), delta: comparison.collectedPct },
          { label: "الإعلانات مقابل السابق", value: signed(comparison.adSpend), delta: comparison.adSpendPct },
          { label: "الطلبات المسلّمة", value: `${comparison.delivered > 0 ? "+" : ""}${formatNumber(comparison.delivered)}`, delta: comparison.deliveredPct },
        ].map((item) => (
          <div key={item.label} className="dz-panel-3d rounded-lg border border-border bg-card px-3 py-2.5">
            <p className="text-[11px] text-muted-foreground">{item.label}</p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
              <span className="num text-[13px] font-semibold text-foreground">{item.value}</span>
              <Delta value={item.delta} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span>سلع {formatMoney(profit.purchaseCost)}</span>
        <span>توصيل صافٍ {formatMoney(profit.netDelivery)}</span>
        <span>مرتجعات {formatMoney(profit.returns)}</span>
        <span>ثابتة {formatMoney(profit.fixedCosts)}</span>
        <span>تكاليف/طلب {formatMoney(profit.perOrderCosts)}</span>
      </div>
    </>
  );
}