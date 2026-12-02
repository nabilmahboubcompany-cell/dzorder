import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteFxRate, getCostsWorkspace } from "@/lib/cost-fns";
import { downloadCsv, formatDate, formatMoney, formatNumber } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import FxRateDialog from "@/components/finance/FxRateDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/_app/fx")({
  head: () => ({ meta: [{ title: "أسعار الصرف — DzOrder" }] }),
  component: FxPage,
});

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

function FxPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { data, isLoading } = useQuery({ queryKey: ["costs"], queryFn: () => getCostsWorkspace() });
  const remove = useServerFn(deleteFxRate);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["costs"] });

  const mutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف السعر");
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

  const rates = data?.rates || [];
  const byCurrency = rates.reduce((acc, rate) => {
    acc[rate.currency] = acc[rate.currency] || [];
    acc[rate.currency].push(rate);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <PageHeader
        title="أسعار الصرف"
        description="سعر الدولار واليورو بالدينار، بتاريخ سريان: يُطبّق على إنفاق ذلك اليوم فقط ولا يغيّر السجلات القديمة."
        action={
          <>
            <Link to="/costs">
              <Button variant="outline" className="h-10 text-[12.5px]">التكاليف</Button>
            </Link>
            <Button className="h-10 gap-2" onClick={() => { setEditing(null); setOpen(true); }}>
              <Plus className="h-4 w-4" /> سعر جديد
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {["USD", "EUR", "GBP"].map((currency) => {
          const latest = (byCurrency[currency] || [])[0];
          return (
            <div key={currency} className="dz-panel-3d rounded-lg border border-border bg-card p-4">
              <p className="text-[12px] font-medium text-muted-foreground">{currency} — الدينار</p>
              <p className="num mt-2 font-display text-[24px] font-bold leading-none text-foreground">
                {latest ? formatNumber(latest.rate) : "—"}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {latest ? `سارٍ من ${formatDate(latest.effective_from)}` : "لا سعر مسجّل بعد"}
              </p>
            </div>
          );
        })}
      </div>

      <Panel>
        <PanelHeader
          title="جدول الأسعار"
          description="الأحدث أولاً — كل سعر يخص إنفاق يومه"
          action={
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-[12px]"
              onClick={() =>
                downloadCsv(
                  "fx-rates.csv",
                  rates.map((rate) => [rate.currency, rate.rate, rate.effective_from, rate.note]),
                  ["العملة", "السعر بالدينار", "تاريخ السريان", "ملاحظة"],
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          }
        />
        {rates.length === 0 ? (
          <EmptyState
            icon={RefreshCw}
            title="لا أسعار صرف"
            description="أضف سعر الدولار أو اليورو ليُحوّل الإنفاق الإعلاني بالعملة الأجنبية إلى دينار."
            action={
              <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-2">
                <Plus className="h-4 w-4" /> أضف سعراً
              </Button>
            }
          />
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>العملة</th>
                  <th className={HEAD}>السعر بالدينار</th>
                  <th className={HEAD}>تاريخ السريان</th>
                  <th className={HEAD}>ملاحظة</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rates.map((rate) => (
                  <tr key={rate.id} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5 text-[12.5px] font-semibold text-foreground">{rate.currency}</td>
                    <td className="num px-3 py-2.5 text-[12.5px]">{formatNumber(rate.rate)}</td>
                    <td className="num px-3 py-2.5 text-[12px] text-muted-foreground">{formatDate(rate.effective_from)}</td>
                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{rate.note || "—"}</td>
                    <td className="px-3 py-2.5 text-left">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => { setEditing(rate); setOpen(true); }} aria-label="تعديل">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive" onClick={() => mutation.mutate(rate.id)} aria-label="حذف">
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

      <div className="dz-panel-3d rounded-lg border border-border bg-card p-4 text-[12px] leading-relaxed text-muted-foreground">
        <p className="mb-1 font-semibold text-foreground">كيف يعمل التحويل</p>
        <p>
          عند تسجيل إنفاق بالدولار أو اليورو، يُبحث عن آخر سعر سريانه في تاريخ الإنفاق أو قبله، ويُثبَّت المبلغ بالدينار على
          السجل. تعديل السعر لاحقاً لا يغيّر أرقاماً قديمة، وأي إنفاق بلا سعر يظهر في «ما ينقص هذا الربح» بدل أن يُحتسب صفراً.
        </p>
        {rates.length > 0 ? (
          <p className="num mt-2">
            مثال: 100 USD بسعر {formatNumber(rates.find((rate) => rate.currency === "USD")?.rate || 0)} ={" "}
            {formatMoney(100 * (rates.find((rate) => rate.currency === "USD")?.rate || 0))}
          </p>
        ) : null}
      </div>

      <FxRateDialog open={open} onOpenChange={setOpen} rate={editing} onSaved={refresh} />
    </div>
  );
}