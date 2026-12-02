import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, Plus, Printer, Receipt, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getFinanceWorkspace } from "@/lib/finance-fns";
import {
  LEDGER_CATEGORIES,
  downloadCsv,
  formatDate,
  formatMoney,
  formatNumber,
  ledgerCategoryLabel,
  ledgerMethodLabel,
} from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import FinanceReports from "@/components/finance/FinanceReports";
import LedgerFormDialog from "@/components/finance/LedgerFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/finance")({
  component: FinancePage,
});

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

function FinancePage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [direction, setDirection] = useState("all");
  const [category, setCategory] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["finance", store?.id, from, to, direction, category],
    enabled: !!store?.id,
    queryFn: () =>
      getFinanceWorkspace({
        data: {
          from: from || null,
          to: to || null,
          direction: direction === "all" ? null : direction,
          category: category === "all" ? null : category,
        },
      }),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (entry) => {
    setEditing(entry);
    setDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState icon={Wallet} title="أنشئ متجرك أولاً" description="الدفتر المالي مرتبط بمتجرك." />;
  }

  const { summary, entries, series, monthly, expenseByCategory, outstanding, outstandingTotal } = data;

  const exportCsv = () =>
    downloadCsv(
      `ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      entries.map((entry) => [
        entry.entry_date,
        entry.direction === "income" ? "دخل" : "مصروف",
        ledgerCategoryLabel(entry.category),
        entry.title,
        entry.amount,
        ledgerMethodLabel(entry.payment_method),
        entry.reference,
        entry.settled ? "محصّل" : "غير محصّل",
        entry.source === "manual" ? "يدوي" : "تلقائي",
      ]),
      ["التاريخ", "النوع", "الفئة", "البيان", "المبلغ", "طريقة الدفع", "المرجع", "الحالة", "المصدر"],
    );

  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="المالية"
          description="دفتر مالي حقيقي: إيرادات محصّلة، مصاريف، أرباح ومستحقات شركات التوصيل"
          action={
            <>
              <Button
                variant="outline"
                onClick={() => window.print()}
                className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
              >
                <Printer className="h-4 w-4" /> طباعة
              </Button>
              <Button
                variant="outline"
                onClick={exportCsv}
                className="h-10 gap-2 rounded-md border-border text-[12.5px] font-medium text-foreground hover:bg-paper-2"
              >
                <Download className="h-4 w-4" /> CSV
              </Button>
              <Button
                onClick={openNew}
                className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
              >
                <Plus className="h-4 w-4" /> حركة جديدة
              </Button>
            </>
          }
        />
      </div>

      <div className="print-area">
        <div className="mb-3 hidden print:block">
          <h2 className="text-lg font-bold">{store?.name} — التقرير المالي</h2>
          <p className="text-xs text-muted-foreground">تاريخ الطباعة: {formatDate(new Date().toISOString())}</p>
        </div>

        <KpiRow
          items={[
            { label: "إيرادات محصّلة", value: formatMoney(summary.incomeSettled), hint: "أموال وصلت فعلياً" },
            { label: "قيد التحصيل", value: formatMoney(summary.incomePending), hint: "عند شركات التوصيل" },
            { label: "إجمالي المصاريف", value: formatMoney(summary.expenses), hint: "كل المصاريف المسجلة" },
            { label: "الربح المحقق", value: formatMoney(summary.realizedProfit), hint: "محصّل − مصاريف" },
          ]}
        />

        <div className="dz-panel-3d mt-3 grid grid-cols-2 divide-x divide-x-reverse divide-border overflow-hidden rounded-lg border border-border bg-card">
          <div className="px-4 py-4 sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-muted-foreground">مستحق عند شركات التوصيل</p>
              <TrendingDown className="h-4 w-4 shrink-0 text-muted-foreground/60" strokeWidth={1.75} />
            </div>
            <p className="num mt-2 font-display text-[22px] font-bold leading-none tracking-tight text-foreground sm:text-[26px]">
              {formatMoney(outstandingTotal)}
            </p>
          </div>
          <div className="px-4 py-4 sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-muted-foreground">طلبات مسلّمة</p>
              <TrendingUp className="h-4 w-4 shrink-0 text-muted-foreground/60" strokeWidth={1.75} />
            </div>
            <p className="num mt-2 font-display text-[22px] font-bold leading-none tracking-tight text-foreground sm:text-[26px]">
              {formatNumber(summary.deliveredOrders)}
            </p>
            <p className="num mt-2 text-[11px] text-muted-foreground">{formatMoney(summary.deliveredRevenue)}</p>
          </div>
        </div>

        {outstanding.length > 0 ? (
          <Panel className="mt-4">
            <PanelHeader title="المستحقات حسب شركة التوصيل" description="ما تم تحصيله وما تم تحويله لكل شركة" />
            <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {outstanding.map((row) => (
                <div key={row.company} className="rounded-md border border-border bg-paper-2/60 p-3 text-xs">
                  <p className="text-[12.5px] font-semibold text-foreground">{row.company}</p>
                  <p className="num mt-1 text-muted-foreground">تحصيل {formatMoney(row.cod)}</p>
                  <p className="num text-accent-foreground">محوّل {formatMoney(row.transferred)}</p>
                  <p className="num mt-1 font-bold text-amber-700">متبقي {formatMoney(row.balance)}</p>
                </div>
              ))}
            </div>
          </Panel>
        ) : null}
      </div>

      <div className="no-print mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          <div className="dz-panel-3d mb-3 rounded-lg border border-border bg-card p-3 sm:p-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="من" />
              <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="إلى" />
              <Select value={direction} onValueChange={setDirection}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحركات</SelectItem>
                  <SelectItem value="income">دخل</SelectItem>
                  <SelectItem value="expense">مصروف</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">كل الفئات</SelectItem>
                  {LEDGER_CATEGORIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Panel>
            <PanelHeader
              title="الحركات المالية"
              description={`${formatNumber(entries.length)} حركة معروضة`}
            />
            {entries.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={Receipt}
                  title="لا توجد حركات مالية"
                  description="تُسجَّل إيرادات الطلبات المسلّمة تلقائياً، وأضف مصاريفك يدوياً."
                  action={
                    <Button
                      onClick={openNew}
                      className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                    >
                      <Plus className="h-4 w-4" /> حركة جديدة
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="max-h-[520px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
                    <tr>
                      <th className={HEAD}>التاريخ</th>
                      <th className={HEAD}>البيان</th>
                      <th className={HEAD}>الفئة</th>
                      <th className={HEAD}>المبلغ</th>
                      <th className={HEAD}>الحالة</th>
                      <th className="px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {entries.map((entry) => (
                      <tr key={entry.id} className="transition-colors hover:bg-paper-2/70">
                        <td className="whitespace-nowrap px-3 py-3 align-middle text-[11.5px] text-muted-foreground">
                          {formatDate(entry.entry_date)}
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <p className="text-[13px] font-medium text-foreground">{entry.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {ledgerMethodLabel(entry.payment_method)}
                            {entry.reference ? ` — ${entry.reference}` : ""}
                            {entry.source !== "manual" ? " — تلقائي" : ""}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 align-middle text-[12px] text-muted-foreground">
                          {ledgerCategoryLabel(entry.category)}
                        </td>
                        <td
                          className={cn(
                            "num whitespace-nowrap px-3 py-3 align-middle text-[13px] font-semibold",
                            entry.direction === "income" ? "text-accent-foreground" : "text-destructive",
                          )}
                        >
                          {entry.direction === "income" ? "+" : "−"}
                          {formatMoney(entry.amount)}
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-[3px] text-[10.5px] font-semibold",
                              entry.settled ? "chip-success" : "chip-warning",
                            )}
                          >
                            {entry.settled ? "محصّل" : "غير محصّل"}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-middle text-left">
                          <button
                            type="button"
                            onClick={() => openEdit(entry)}
                            className="text-[12px] font-semibold text-primary hover:underline"
                          >
                            تعديل
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="تقرير الإيرادات والأرباح" description="المقارنة بين الإيراد والربح" />
            <div className="p-4">
              <FinanceReports series={series} monthly={monthly} />
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="توزيع المصاريف" description="نسبة كل فئة من إجمالي المصاريف" />
            <div className="space-y-3 p-4">
              {Object.keys(expenseByCategory).length === 0 ? (
                <p className="text-[13px] text-muted-foreground">لا توجد مصاريف مسجلة.</p>
              ) : (
                Object.entries(expenseByCategory).map(([key, total]) => {
                  const percent = summary.expenses ? Math.round((total / summary.expenses) * 100) : 0;
                  return (
                    <div key={key}>
                      <div className="mb-1.5 flex justify-between text-[12px] text-muted-foreground">
                        <span>{ledgerCategoryLabel(key)}</span>
                        <span className="num font-medium text-foreground">{formatMoney(total)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-paper-3">
                        <div className="h-full rounded-full bg-destructive/70" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
              <div className="rounded-md border border-border bg-paper-2/60 p-3 text-[11.5px] leading-relaxed text-muted-foreground">
                لا تُحتسب الطلبات قيد التوصيل كإيراد محقق، والطلبات الملغاة لا تُحتسب كمبيعات. الدخل يُعتبر محصّلاً فقط
                بعد تأكيد استلام المبلغ من شركة التوصيل.
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <LedgerFormDialog open={dialogOpen} onOpenChange={setDialogOpen} entry={editing} />
    </div>
  );
}