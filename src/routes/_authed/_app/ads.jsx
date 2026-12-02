import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Megaphone, Plus, Target, TrendingUp, Wallet, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAdSpend, getAdsOverview, listAdSpend, listLandingOptions } from "@/lib/growth-fns";
import { PageHeader, Panel, PanelHeader, StatCard, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import SpendDialog from "@/components/growth/SpendDialog";
import CampaignTable from "@/components/growth/CampaignTable";
import AdAccountsPanel from "@/components/growth/AdAccountsPanel";
import ConversionEventsPanel from "@/components/growth/ConversionEventsPanel";
import CatalogFeedPanel from "@/components/growth/CatalogFeedPanel";
import { downloadCsv, formatDate, formatMoney, formatNumber } from "@/lib/constants";

export const Route = createFileRoute("/_authed/_app/ads")({
  head: () => ({ meta: [{ title: "الإعلانات والربح — DzOrder" }] }),
  component: AdsPage,
});

const PLATFORM_LABEL = { meta: "Meta", tiktok: "TikTok", snapchat: "Snapchat", google: "Google", other: "أخرى" };

function AdsPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const overviewFn = useServerFn(getAdsOverview);
  const spendFn = useServerFn(listAdSpend);
  const landingsFn = useServerFn(listLandingOptions);
  const removeSpend = useServerFn(deleteAdSpend);

  const { data: overview, isLoading } = useQuery({
    queryKey: ["ads-overview"],
    queryFn: () => overviewFn({ data: { days: 30 } }),
  });
  const { data: spends = [] } = useQuery({ queryKey: ["ads-spend"], queryFn: () => spendFn() });
  const { data: landings = [] } = useQuery({ queryKey: ["ads-landings"], queryFn: () => landingsFn() });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["ads-overview"] });
    queryClient.invalidateQueries({ queryKey: ["ads-spend"] });
  };

  const removeMutation = useMutation({
    mutationFn: (id) => removeSpend({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف السجل");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="الإعلانات والربح"
        description="سجّل إنفاق كل حملة، واعرف كم كلّفك الطلب المُسلّم وكم بقي لك صافياً بعد السلعة والمرتجعات والإعلانات."
        action={
          <Button className="gap-2" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> إضافة إنفاق
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="إنفاق الإعلانات" value={formatMoney(overview?.spend)} icon={Megaphone} hint="آخر 30 يوماً" />
        <StatCard label="الإيراد المحصّل" value={formatMoney(overview?.revenue)} icon={Wallet} hint={`${formatNumber(overview?.deliveredCount)} طلب مسلّم`} />
        <StatCard label="تكلفة الطلب المُسلّم" value={formatMoney(overview?.costPerDelivered)} icon={Target} tone="brand" hint={`ROAS ${overview?.roas || 0}x`} />
        <StatCard label="الربح الصافي" value={formatMoney(overview?.netProfit)} icon={TrendingUp} tone="ink" hint="بعد السلع والمرتجعات والإعلانات" />
      </div>

      <Panel>
        <PanelHeader title="أداء الحملات" description="كل حملة تُقارن بعدد الطلبات المسلّمة وتكلفتها الحقيقية." />
        {isLoading ? (
          <div className="grid place-items-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : overview?.campaigns?.length ? (
          <CampaignTable campaigns={overview.campaigns} />
        ) : (
          <EmptyState
            icon={Megaphone}
            title="لا توجد حملات مسجّلة بعد"
            description="أضف إنفاق حملة واحدة، وسيحسب النظام تكلفة الطلب المُسلّم والربح الصافي تلقائياً."
          />
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="سجل الإنفاق"
          description="آخر 60 سجلاً، يمكنك حذف أي سجل خاطئ."
          action={
            spends.length ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() =>
                  downloadCsv(
                    "ad-spend.csv",
                    spends.map((row) => [
                      row.spend_date,
                      PLATFORM_LABEL[row.platform] || row.platform,
                      row.campaign,
                      row.amount,
                      row.landing_slug,
                    ]),
                    ["التاريخ", "المنصة", "الحملة", "المبلغ بالدينار", "صفحة الهبوط"],
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            ) : null
          }
        />
        {spends.length === 0 ? (
          <EmptyState icon={Wallet} title="السجل فارغ" description="كل سجل إنفاق يظهر هنا مع تاريخه ومنصته." />
        ) : (
          <div className="divide-y divide-border">
            {spends.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">{row.campaign}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {PLATFORM_LABEL[row.platform] || row.platform} · {formatDate(row.spend_date)}
                    {row.landing_slug ? ` · /offer/${row.landing_slug}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num text-[13px] font-semibold text-foreground">{formatMoney(row.amount)}</span>
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive" onClick={() => removeMutation.mutate(row.id)} disabled={removeMutation.isPending} aria-label="حذف">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <AdAccountsPanel onChanged={refresh} />

      <ConversionEventsPanel />

      <CatalogFeedPanel />

      <p className="text-[11.5px] leading-relaxed text-muted-foreground">
        الربح الصافي = إيراد الطلبات المسلّمة − تكلفة السلع − إيراد المرتجعات والمرفوض − إنفاق الإعلانات.
        تكلفة الطلب المُسلّم تُحسب من إنفاقك الحقيقي وطلباتك المسلّمة فقط، بلا تقدير.
      </p>

      <SpendDialog open={open} onOpenChange={setOpen} landings={landings} onSaved={refresh} />
    </div>
  );
}