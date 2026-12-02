import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, TrendingUp, Users, PackageCheck, XCircle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getSellerStats } from "@/lib/stats-fns";
import { ORDER_STATUSES, formatMoney, formatNumber } from "@/lib/constants";
import { PageHeader, Panel, PanelHeader, EmptyState, ErrorBlock } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import CancellationCostPanel from "@/components/stats/CancellationCostPanel";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/_app/stats")({
  component: StatsPage,
});

const COLORS = ["#1FA463", "#2563eb", "#d99a2b", "#8b5cf6", "#c2453a", "#0ea5e9", "#14b8a6", "#f97316"];
const GRID = "#e3eae5";
const AXIS = "#7b8a83";

const dayLabel = (value) =>
  new Intl.DateTimeFormat("fr-DZ", { day: "2-digit", month: "2-digit", timeZone: "Africa/Algiers" }).format(new Date(value));

// ملخص واحد للفترة الحالية والسابقة، حتى تُحسب المقارنة بالمنطق نفسه.
function summarize(data) {
  const orders = data?.orders ?? [];
  const byDay = {};
  orders.forEach((order) => {
    const key = dayLabel(order.created_date);
    byDay[key] = (byDay[key] || 0) + 1;
  });

  const statusCounts = {};
  orders.forEach((order) => {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
  });

  const wilayaCounts = {};
  orders.forEach((order) => {
    const key = order.wilaya_name || "غير محددة";
    wilayaCounts[key] = (wilayaCounts[key] || 0) + 1;
  });

  const deliveredIds = new Set(orders.filter((o) => o.status === "delivered").map((o) => o.id));
  const productTotals = {};
  (data?.items ?? []).forEach((item) => {
    if (!deliveredIds.has(item.order_id)) return;
    const key = item.product_name;
    productTotals[key] = (productTotals[key] || 0) + (Number(item.line_total) || 0);
  });

  const total = orders.length;
  const cancelled = (statusCounts.cancelled || 0) + (statusCounts.refused || 0) + (statusCounts.returned || 0);
  const delivered = statusCounts.delivered || 0;
  const repeatCustomers = (data?.customers ?? []).filter((c) => (c.orders_count || 0) > 1).length;
  const customersTotal = (data?.customers ?? []).length;

  return {
    ordersByDay: Object.entries(byDay)
      .map(([day, count]) => ({ day, count }))
      .reverse(),
    statusData: ORDER_STATUSES.filter((s) => statusCounts[s.value]).map((s) => ({
      name: s.label,
      value: statusCounts[s.value],
    })),
    topWilayas: Object.entries(wilayaCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    topProducts: Object.entries(productTotals)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6),
    total,
    delivered,
    cancelled,
    cancelRate: total ? Math.round((cancelled / total) * 100) : 0,
    deliveryRate: total ? Math.round((delivered / total) * 100) : 0,
    repeatRate: customersTotal ? Math.round((repeatCustomers / customersTotal) * 100) : 0,
    revenue: orders.filter((o) => o.status === "delivered").reduce((sum, o) => sum + (Number(o.total) || 0), 0),
  };
}

// نسبة التغير عن الفترة السابقة — نص فقط، بلا ادعاء عندما لا توجد بيانات سابقة.
function deltaLabel(current, previous) {
  if (!previous) return "لا توجد بيانات للفترة السابقة";
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return "بلا تغيير عن الفترة السابقة";
  return `${change > 0 ? "+" : ""}${change}% عن الفترة السابقة`;
}

const shiftDays = (value, days) => {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

function StatsPage() {
  const { data: workspace, isLoading: workspaceLoading } = useWorkspace();
  const store = workspace?.store;
  const fetchStats = useServerFn(getSellerStats);
  const today = new Date();
  const [from, setFrom] = useState(new Date(today.getTime() - 29 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(today.toISOString().slice(0, 10));

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["stats", store?.id, from, to],
    enabled: !!store?.id,
    retry: 1,
    queryFn: () => fetchStats({ data: { from, to } }),
  });

  const spanDays = Math.max(
    1,
    Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1,
  );
  const prevTo = shiftDays(from, -1);
  const prevFrom = shiftDays(prevTo, -(spanDays - 1));

  const { data: prevData } = useQuery({
    queryKey: ["stats-prev", store?.id, prevFrom, prevTo],
    enabled: !!store?.id && !isError && !!from && !!to,
    retry: 1,
    queryFn: () => fetchStats({ data: { from: prevFrom, to: prevTo } }),
  });

  const stats = useMemo(() => summarize(data), [data]);
  const prevStats = useMemo(() => summarize(prevData), [prevData]);

  if (workspaceLoading || (store?.id && isLoading)) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!store?.id) {
    return (
      <div>
        <PageHeader title="الإحصائيات" description="أرقام حقيقية من طلبات متجرك خلال الفترة المختارة" />
        <EmptyState title="لا يوجد متجر بعد" description="أنشئ متجرك أولاً لتظهر إحصائيات طلباتك." />
      </div>
    );
  }

  if (isError) {
    return (
      <div>
        <PageHeader title="الإحصائيات" description="أرقام حقيقية من طلبات متجرك خلال الفترة المختارة" />
        <ErrorBlock
          title="تعذر تحميل الإحصائيات"
          description={error?.message || "تحقق من اتصالك ثم أعد المحاولة."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="الإحصائيات"
        description="أرقام حقيقية من طلبات متجرك خلال الفترة المختارة"
        action={
          isFetching ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null
        }
      />

      <div className="dz-panel-3d mb-3 rounded-lg border border-border bg-card p-3 sm:p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-muted-foreground">من تاريخ</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11.5px] font-medium text-muted-foreground">إلى تاريخ</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </div>

      <p className="mb-2 text-[11.5px] text-muted-foreground">
        المقارنة مع الفترة السابقة: {prevFrom} → {prevTo} (نفس عدد الأيام)
      </p>

      <KpiRow
        items={[
          {
            label: "الطلبات في الفترة",
            value: formatNumber(stats.total),
            hint: `${stats.deliveryRate}% مسلّمة — ${deltaLabel(stats.total, prevStats.total)}`,
          },
          {
            label: "الإيرادات المحققة",
            value: formatMoney(stats.revenue),
            hint: `من الطلبات المسلّمة — ${deltaLabel(stats.revenue, prevStats.revenue)}`,
          },
          {
            label: "نسبة الإلغاء والرفض",
            value: `${stats.cancelRate}%`,
            hint: `${formatNumber(stats.cancelled)} طلب — ${deltaLabel(stats.cancelRate, prevStats.cancelRate)}`,
          },
          {
            label: "الزبائن المتكررون",
            value: `${stats.repeatRate}%`,
            hint: "طلبوا أكثر من مرة",
          },
        ]}
      />

      {stats.total === 0 ? (
        <div className="mt-4">
          <EmptyState title="لا توجد بيانات في هذه الفترة" description="اختر فترة أخرى أو سجّل طلبات جديدة." />
        </div>
      ) : (
        <>
          <Panel className="mt-4">
            <PanelHeader title="الطلبات حسب اليوم" description="تطور حجم الطلبات خلال الفترة" />
            <div className="p-4">
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.ordersByDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: AXIS }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS }} />
                    <Tooltip contentStyle={{ borderRadius: 10, border: `1px solid ${GRID}`, fontSize: 12 }} />
                    <Bar dataKey="count" fill="#1FA463" radius={[5, 5, 0, 0]} name="طلبات" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Panel>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader title="توزيع الحالات" description="أين تقف طلباتك الآن" />
              <div className="p-4">
                <div className="h-64 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stats.statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                        {stats.statusData.map((entry, index) => (
                          <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 10, border: `1px solid ${GRID}`, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {stats.statusData.map((entry, index) => (
                    <span key={entry.name} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                      {entry.name} ({entry.value})
                    </span>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="أهم الولايات" description="أكثر الولايات طلباً" />
              <div className="p-4">
                <div className="h-64 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.topWilayas} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: AXIS }} />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11, fill: AXIS }} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: `1px solid ${GRID}`, fontSize: 12 }} />
                      <Bar dataKey="count" fill="#17312c" radius={[0, 5, 5, 0]} name="طلبات" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Panel>
          </div>

          <Panel className="mt-4">
            <PanelHeader title="المنتجات الأكثر مبيعاً" description="بالقيمة المسلّمة" />
            <div className="space-y-2.5 p-4">
              {stats.topProducts.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">لا توجد مبيعات مسلّمة في هذه الفترة.</p>
              ) : (
                stats.topProducts.map((product, index) => (
                  <div key={product.name} className="flex items-center gap-3">
                    <span className="num grid h-6 w-6 place-items-center rounded-md bg-paper-2 text-[11px] font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{product.name}</span>
                    <span className="num text-[13px] font-semibold text-foreground">{formatMoney(product.total)}</span>
                  </div>
                ))
              )}
            </div>
          </Panel>

          <div className="mt-4">
            <CancellationCostPanel storeId={store?.id} />
          </div>
        </>
      )}
    </div>
  );
}