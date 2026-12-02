import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, Coins, Download, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCostRule, deleteFixedCost, getCostsWorkspace } from "@/lib/cost-fns";
import { downloadCsv, formatDate, formatMoney } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import FixedCostDialog from "@/components/finance/FixedCostDialog";
import CostRuleDialog from "@/components/finance/CostRuleDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/costs")({
  head: () => ({ meta: [{ title: "التكاليف — DzOrder" }] }),
  component: CostsPage,
});

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

const FREQUENCY_LABEL = { monthly: "شهري", quarterly: "ربع سنوي", yearly: "سنوي" };
const CATEGORY_LABEL = { rent: "إيجار", salaries: "رواتب", subscriptions: "اشتراكات", internet: "إنترنت", other: "أخرى" };
const TYPE_LABEL = { packaging: "تغليف", agent_commission: "عمولة وكيل", cod_fee: "رسوم COD", other: "أخرى" };
const CALC_LABEL = { per_order: "ثابت/طلب", percent_cod: "نسبة من COD", percent_revenue: "نسبة من الطلب" };

function CostsPage() {
  const queryClient = useQueryClient();
  const [horizon, setHorizon] = useState(30);
  const [fixedOpen, setFixedOpen] = useState(false);
  const [editingFixed, setEditingFixed] = useState(null);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["costs"], queryFn: () => getCostsWorkspace() });
  const removeFixed = useServerFn(deleteFixedCost);
  const removeRule = useServerFn(deleteCostRule);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["costs"] });

  const fixedMutation = useMutation({
    mutationFn: (id) => removeFixed({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف التكلفة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });
  const ruleMutation = useMutation({
    mutationFn: (id) => removeRule({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف القاعدة");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!data) {
    return <EmptyState icon={Coins} title="أنشئ متجرك أولاً" description="التكاليف مرتبطة بمتجرك." />;
  }

  const upcoming = data.upcoming.find((row) => row.horizon === horizon) || data.upcoming[0];

  return (
    <div className="space-y-4">
      <PageHeader
        title="التكاليف"
        description="المصاريف الثابتة الشهرية وقواعد التكلفة لكل طلب، وما سيُخصم من ربحك في الأيام القادمة."
        action={
          <>
            <Link to="/fx">
              <Button variant="outline" className="h-10 text-[12.5px]">أسعار الصرف</Button>
            </Link>
            <Button
              className="h-10 gap-2"
              onClick={() => {
                setEditingFixed(null);
                setFixedOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> تكلفة ثابتة
            </Button>
          </>
        }
      />

      <KpiRow
        items={[
          { label: "ثابتة شهرياً", value: formatMoney(data.monthlyFixed), hint: `${data.fixedCosts.length} بند` },
          { label: "تكاليف/طلب ثابتة", value: formatMoney(data.perOrderEstimate), hint: `${data.rules.length} قاعدة` },
          { label: `قادم ${horizon} يوم`, value: formatMoney(upcoming?.total || 0), hint: `${upcoming?.items.length || 0} استحقاق` },
          { label: "طلبات مسلّمة/30 يوم", value: String(data.delivered30), hint: "أساس تقدير التكاليف المتغيرة" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader
            title="المصاريف الثابتة"
            description="إيجار، رواتب، اشتراكات — تُوزّع على أيام الفترة عند حساب الربح"
            action={
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() =>
                  downloadCsv(
                    "fixed-costs.csv",
                    data.fixedCosts.map((cost) => [
                      cost.title,
                      cost.amount,
                      FREQUENCY_LABEL[cost.frequency] || cost.frequency,
                      CATEGORY_LABEL[cost.category] || cost.category,
                      cost.start_date,
                      cost.end_date,
                      cost.is_active ? "نشط" : "موقوف",
                    ]),
                    ["البيان", "المبلغ", "التكرار", "الفئة", "من", "إلى", "الحالة"],
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            }
          />
          {data.fixedCosts.length === 0 ? (
            <EmptyState
              icon={Coins}
              title="لا تكاليف ثابتة"
              description="بدونها يظهر الربح أعلى من الحقيقة، لأن الإيجار والرواتب لا تُخصم."
              action={
                <Button onClick={() => { setEditingFixed(null); setFixedOpen(true); }} className="gap-2">
                  <Plus className="h-4 w-4" /> أضف أول تكلفة
                </Button>
              }
            />
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-paper-2">
                  <tr>
                    <th className={HEAD}>البيان</th>
                    <th className={HEAD}>المبلغ</th>
                    <th className={HEAD}>التكرار</th>
                    <th className={HEAD}>الفئة</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.fixedCosts.map((cost) => (
                    <tr key={cost.id} className="hover:bg-paper-2/70">
                      <td className="px-3 py-2.5">
                        <p className="text-[12.5px] font-medium text-foreground">{cost.title}</p>
                        <p className="text-[11px] text-muted-foreground">من {formatDate(cost.start_date)}{cost.end_date ? ` إلى ${formatDate(cost.end_date)}` : ""}</p>
                      </td>
                      <td className="num px-3 py-2.5 text-[12.5px]">{formatMoney(cost.amount)}</td>
                      <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{FREQUENCY_LABEL[cost.frequency]}</td>
                      <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{CATEGORY_LABEL[cost.category]}</td>
                      <td className="px-3 py-2.5 text-left">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => { setEditingFixed(cost); setFixedOpen(true); }} aria-label="تعديل">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive" onClick={() => fixedMutation.mutate(cost.id)} aria-label="حذف">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title={`ما هو قادم`}
            description="الاستحقاقات المتوقعة من التكاليف الثابتة"
            action={
              <div className="flex gap-1">
                {[7, 30, 90].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setHorizon(value)}
                    className={cn(
                      "rounded-md px-2 py-1 text-[11.5px] font-medium",
                      horizon === value ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-paper-2",
                    )}
                  >
                    {value} يوم
                  </button>
                ))}
              </div>
            }
          />
          {!upcoming || upcoming.items.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-6 text-[12.5px] text-muted-foreground">
              <CalendarClock className="h-4 w-4" /> لا استحقاقات في هذه الفترة.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-border bg-paper-2/60 px-4 py-2.5">
                <span className="text-[12px] text-muted-foreground">الإجمالي</span>
                <span className="num text-[13px] font-semibold text-foreground">{formatMoney(upcoming.total)}</span>
              </div>
              <ul className="max-h-[320px] divide-y divide-border overflow-auto">
                {upcoming.items.map((item, index) => (
                  <li key={`${item.title}-${item.due}-${index}`} className="flex items-center justify-between px-4 py-2">
                    <div>
                      <p className="text-[12.5px] font-medium text-foreground">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">{formatDate(item.due)}</p>
                    </div>
                    <span className="num text-[12.5px] text-foreground">{formatMoney(item.amount)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="تكاليف لكل طلب"
          description="تغليف، عمولة وكيل، رسوم الدفع عند الاستلام — تُخصم من كل طلب"
          action={
            <div className="flex gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() =>
                  downloadCsv(
                    "cost-rules.csv",
                    data.rules.map((rule) => [rule.name, TYPE_LABEL[rule.type] || rule.type, CALC_LABEL[rule.calc] || rule.calc, rule.value]),
                    ["الاسم", "النوع", "الطريقة", "القيمة"],
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
              <Button size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => { setEditingRule(null); setRuleOpen(true); }}>
                <Plus className="h-3.5 w-3.5" /> قاعدة
              </Button>
            </div>
          }
        />
        {data.rules.length === 0 ? (
          <EmptyState
            icon={Coins}
            title="لا قواعد تكلفة لكل طلب"
            description="أضف التغليف أو عمولة الوكيل ليُخصم من ربح كل طلب تلقائياً."
          />
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>الاسم</th>
                  <th className={HEAD}>النوع</th>
                  <th className={HEAD}>الطريقة</th>
                  <th className={HEAD}>القيمة</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.rules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5 text-[12.5px] font-medium text-foreground">{rule.name}</td>
                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{TYPE_LABEL[rule.type]}</td>
                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{CALC_LABEL[rule.calc]}</td>
                    <td className="num px-3 py-2.5 text-[12.5px]">
                      {rule.calc === "per_order" ? formatMoney(rule.value) : `${rule.value}%`}
                    </td>
                    <td className="px-3 py-2.5 text-left">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => { setEditingRule(rule); setRuleOpen(true); }} aria-label="تعديل">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive" onClick={() => ruleMutation.mutate(rule.id)} aria-label="حذف">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <FixedCostDialog open={fixedOpen} onOpenChange={setFixedOpen} cost={editingFixed} onSaved={refresh} />
      <CostRuleDialog open={ruleOpen} onOpenChange={setRuleOpen} rule={editingRule} onSaved={refresh} />
    </div>
  );
}