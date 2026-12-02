import { Suspense, lazy, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { getDashboardOverview } from "@/lib/dashboard-fns";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/lib/AuthContext";
import { PageHeader, Panel, PanelHeader, EmptyState, ErrorBlock } from "@/components/dashboard/ui";
import KpiCards from "@/components/dashboard/KpiCards";
import NeedsAction from "@/components/dashboard/NeedsAction";
import ActivityPanel from "@/components/dashboard/ActivityPanel";
import QuickActions from "@/components/dashboard/QuickActions";
import SetupChecklist from "@/components/dashboard/SetupChecklist";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import DashboardHero from "@/components/dashboard/DashboardHero";
import DateRangeFilter from "@/components/dashboard/DateRangeFilter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Recharts is the heaviest dependency on this page: load it only when the chart mounts.
const TrendChart = lazy(() => import("@/components/dashboard/TrendChart"));

export const Route = createFileRoute("/_authed/_app/dashboard")({
  component: DashboardPage,
});

const RANGE_LABELS = {
  today: "اليوم",
  yesterday: "أمس",
  "7d": "آخر 7 أيام",
  "30d": "آخر 30 يوماً",
  "90d": "آخر 90 يوماً",
  month: "هذا الشهر",
  custom: "فترة مخصصة",
};

const LEGEND = [
  { label: "طلبات", className: "bg-chart-1" },
  { label: "مؤكدة", className: "bg-chart-3" },
  { label: "مسلّمة", className: "bg-chart-2" },
];

function DashboardPage() {
  const { data: workspace } = useWorkspace();
  const { user } = useAuth();
  const [range, setRange] = useState("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["dashboard-overview", workspace?.store?.id, range, from, to],
    queryFn: () => getDashboardOverview({ data: { range, from: from || null, to: to || null } }),
    enabled: !!workspace?.store,
    placeholderData: (previous) => previous,
  });

  const store = workspace?.store;
  const subscription = workspace?.subscription;
  const permissions = workspace?.access?.permissions || [];
  const periodLabel = RANGE_LABELS[range] || "الفترة المحددة";
  const firstName = (user?.full_name || "").split(" ")[0];
  const canWrite = permissions.includes("*") || permissions.includes("orders.write");
  const planLabel = store?.plan_name
    ? `خطة ${store.plan_name}`
    : subscription?.status === "trial"
      ? "فترة تجريبية"
      : "DzOrder";

  const hero = (
    <DashboardHero
      firstName={firstName}
      storeName={store?.name || "متجري"}
      periodLabel={periodLabel}
      planLabel={planLabel}
      onRefresh={() => refetch()}
      isFetching={isFetching}
      canWrite={canWrite}
    />
  );

  const header = (
    <PageHeader
      title={firstName ? `مرحباً، ${firstName}` : "لوحة التحكم"}
      description={`${store?.name || "متجري"} · ${periodLabel}`}
      action={
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
          className="h-9 gap-1.5 rounded-md border-border px-3 text-[13px] font-medium"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          {isFetching ? "جارٍ التحديث…" : "تحديث"}
        </Button>
      }
    />
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div>
        {header}
        <ErrorBlock
          title="تعذر تحميل بيانات اللوحة"
          description="حدث خطأ أثناء جلب الأرقام. أعد المحاولة، وإن تكرر الخطأ راجع صلاحيات فريقك."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        {header}
        <EmptyState
          icon={RefreshCw}
          title="لا يوجد متجر مرتبط بحسابك"
          description="أنشئ متجرك أولاً لتظهر لك المؤشرات."
        />
      </div>
    );
  }

  const setupSteps = [
    { label: "أنشئ متجرك", done: !!store, to: "/store" },
    { label: "أضف منتجك الأول", done: (data.products_count || 0) > 0, to: "/products/new" },
    { label: "سجّل أول طلب", done: (data.totals?.orders || 0) > 0, to: "/orders/new" },
    { label: "اربط شركة توصيل", done: !!store?.delivery_company_id, to: "/delivery" },
    { label: "فعّل باقتك", done: !!subscription && subscription.status !== "trial", to: "/billing" },
  ];

  return (
    <div className="animate-fade-up space-y-4">
      {hero}

      <KpiCards items={data.kpis} />

      <Panel className="dz-panel-3d overflow-hidden">
        <PanelHeader
          title="الطلبات"
          description={`${periodLabel} · طلبات ومؤكدة ومسلّمة`}
          action={
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden items-center gap-3 text-[12px] text-muted-foreground sm:flex">
                {LEGEND.map((item) => (
                  <span key={item.label} className="flex items-center gap-1.5">
                    <span className={cn("h-1.5 w-1.5 rounded-full", item.className)} /> {item.label}
                  </span>
                ))}
              </div>
              <DateRangeFilter value={range} onChange={setRange} from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
            </div>
          }
        />
        <div className="px-2 pb-2 pt-3">
          <Suspense fallback={<div className="shimmer mx-4 my-4 h-[260px] rounded-md" />}>
            <TrendChart data={data.series} mode="lines" height={260} />
          </Suspense>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-12">
        <NeedsAction counts={data.needsAction} className="dz-panel-3d lg:col-span-7" />
        <QuickActions permissions={permissions} className="dz-panel-3d lg:col-span-5" />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <ActivityPanel items={data.activity} className="dz-panel-3d lg:col-span-7" />
        <SetupChecklist steps={setupSteps} className="dz-panel-3d lg:col-span-5" />
      </div>
    </div>
  );
}