import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FlaskConical, Loader2, Wallet } from "lucide-react";
import { getProfitWorkspace } from "@/lib/profit-fns";
import { formatDate } from "@/lib/constants";
import { PERIOD_LABELS } from "@/lib/profit";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import ProfitKpis from "@/components/finance/ProfitKpis";
import MissingProfitCard from "@/components/finance/MissingProfitCard";
import ProfitTables from "@/components/finance/ProfitTables";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/profit")({
  head: () => ({ meta: [{ title: "الربح الصافي — DzOrder" }] }),
  component: ProfitPage,
});

const PERIODS = ["today", "7d", "month", "last_month", "custom"];

function ProfitPage() {
  const [period, setPeriod] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["profit", period, from, to],
    queryFn: () => getProfitWorkspace({ data: { period, from: from || null, to: to || null } }),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="الربح الصافي"
        description="المحصّل ناقص سعر الشراء والتوصيل الصافي والمرتجعات والإعلانات والتكاليف الثابتة والتكاليف لكل طلب."
        action={
          <Link to="/product-study">
            <Button variant="outline" className="h-10 gap-2 text-[12.5px]">
              <FlaskConical className="h-4 w-4" /> دراسة منتج
            </Button>
          </Link>
        }
      />

      <div className="dz-panel-3d flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto">
          {PERIODS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
                period === key ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-paper-2",
              )}
            >
              {PERIOD_LABELS[key]}
            </button>
          ))}
        </div>
        {period === "custom" ? (
          <div className="flex items-center gap-2">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-auto" aria-label="من" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-auto" aria-label="إلى" />
          </div>
        ) : data ? (
          <p className="num text-[11.5px] text-muted-foreground">
            {formatDate(data.range.from)} — {formatDate(data.range.to)} · يُقارن مع {formatDate(data.range.previousFrom)} إلى{" "}
            {formatDate(data.range.previousTo)}
          </p>
        ) : null}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !data ? (
        <EmptyState icon={Wallet} title="أنشئ متجرك أولاً" description="الربح الصافي يُحسب من طلبات متجرك." />
      ) : (
        <>
          <ProfitKpis
            profit={data.profit}
            comparison={data.comparison}
            funnel={data.funnel}
            adCostPerDelivered={data.adCostPerDelivered}
            deliveredCount={data.deliveredCount}
          />

          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <MissingProfitCard alerts={data.alerts} />
            <Panel>
              <PanelHeader title="معادلة الربح" description="كل سطر يُخصم من المحصّل" />
              <ul className="divide-y divide-border text-[12.5px]">
                {[
                  ["المحصّل", data.profit.collected],
                  ["− سعر الشراء", -data.profit.purchaseCost],
                  ["− التوصيل الصافي", -data.profit.netDelivery],
                  ["− الإرجاعات", -data.profit.returns],
                  ["− مصاريف الإعلانات", -data.profit.adSpend],
                  ["− المصاريف الثابتة", -data.profit.fixedCosts],
                  ["− التكاليف لكل طلب", -data.profit.perOrderCosts],
                ].map(([label, value]) => (
                  <li key={label} className="flex items-center justify-between px-4 py-2">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="num font-medium text-foreground">{new Intl.NumberFormat("fr-DZ").format(value)}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-paper-2/60 px-4 py-2.5">
                  <span className="font-semibold text-foreground">= الربح الصافي</span>
                  <span
                    className={cn(
                      "num font-bold",
                      data.profit.netProfit >= 0 ? "text-accent-foreground" : "text-destructive",
                    )}
                  >
                    {new Intl.NumberFormat("fr-DZ").format(data.profit.netProfit)}
                  </span>
                </li>
              </ul>
            </Panel>
          </div>

          <ProfitTables
            orders={data.orders}
            campaigns={data.campaigns}
            products={data.products}
            wilayas={data.wilayas}
          />

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            صافي التوصيل = ما دفعته لشركة التوصيل − ما دفعه الزبون. عند غياب تكلفة الشحنة يُفترض التعادل. حصة الإعلان لكل طلب
            = إنفاق الفترة ÷ عدد الطلبات المسلّمة، لذلك يظهر الربح بعد الإعلان على مستوى الفترة لا على مستوى الطلب وحده.
          </p>
        </>
      )}
    </div>
  );
}