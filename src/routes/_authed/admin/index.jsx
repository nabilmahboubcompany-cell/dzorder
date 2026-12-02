import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, LifeBuoy, Receipt } from "lucide-react";
import { adminOverview } from "@/lib/admin-fns";
import { formatDate, formatMoney, formatNumber } from "@/lib/constants";
import { AdminPageHeader, Chip, Panel } from "@/components/admin/kit";

export const Route = createFileRoute("/_authed/admin/")({
  component: AdminHomePage,
});

function AdminHomePage() {
  const fetchOverview = useServerFn(adminOverview);
  const { data, isLoading } = useQuery({ queryKey: ["admin-overview"], queryFn: () => fetchOverview() });

  if (isLoading || !data) {
    return (
      <div>
        <AdminPageHeader title="نظرة عامة على المنصة" description="أرقام حقيقية من قاعدة البيانات" />
        <div className="grid gap-3 lg:grid-cols-12">
          <div className="shimmer h-[220px] rounded-lg lg:col-span-6" />
          <div className="grid grid-cols-2 gap-3 lg:col-span-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="shimmer h-[102px] rounded-lg" />
            ))}
          </div>
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-12">
          <div className="shimmer h-[280px] rounded-lg lg:col-span-7" />
          <div className="shimmer h-[280px] rounded-lg lg:col-span-5" />
        </div>
      </div>
    );
  }

  const attention = [
    ...(data.pendingList || []).map((payment) => ({
      key: `p-${payment.id}`,
      to: "/admin/payments",
      tone: "amber",
      icon: Receipt,
      title: `${payment.store_name} — ${formatMoney(payment.amount)}`,
      meta: `دفعة بانتظار المراجعة · ${payment.plan_name || "باقة"}`,
    })),
    ...(data.ticketList || []).map((ticket) => ({
      key: `t-${ticket.id}`,
      to: "/admin/tickets/$ticketId",
      params: { ticketId: ticket.id },
      tone: ticket.priority === "high" ? "danger" : "info",
      icon: LifeBuoy,
      title: ticket.subject,
      meta: `${ticket.store_name} · ${ticket.ticket_number}`,
    })),
  ];

  return (
    <div className="animate-fade-up">
      <AdminPageHeader title="نظرة عامة على المنصة" description="كل ما يحتاج انتباهك الآن، في شاشة واحدة." />

      <div className="grid gap-3 lg:grid-cols-12">
        <div className="rounded-lg bg-navy-900 p-5 text-navy-50 sm:p-7 lg:col-span-6">
          <p className="text-[13px] text-navy-300">قيمة الطلبات المسلّمة</p>
          <p className="num mt-5 font-display text-[clamp(2.25rem,5vw,4.5rem)] font-bold leading-[1.05] tracking-tight">
            {formatMoney(data.gmv)}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[12px] text-navy-400">
            <span>إجمالي المبيعات المحققة</span>
            <span className="num">{formatNumber(data.totalOrders)} طلب</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-6">
          <Link to="/admin/sellers" className="rounded-lg border border-border bg-card p-5 transition-colors hover:bg-paper-2">
            <p className="text-[12.5px] text-muted-foreground">البائعون</p>
            <p className="num mt-3 font-display text-[32px] font-semibold leading-none text-foreground">
              {formatNumber(data.sellers)}
            </p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">متجر مسجّل على المنصة</p>
          </Link>
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-[12.5px] text-muted-foreground">إجمالي الطلبات</p>
            <p className="num mt-3 font-display text-[32px] font-semibold leading-none text-foreground">
              {formatNumber(data.totalOrders)}
            </p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">عبر كل المتاجر</p>
          </div>
          <Link to="/admin/payments" className="rounded-lg border border-border bg-card p-5 transition-colors hover:bg-paper-2">
            <p className="text-[12.5px] text-muted-foreground">مدفوعات قيد المراجعة</p>
            <p className="num mt-3 font-display text-[32px] font-semibold leading-none text-foreground">
              {formatNumber(data.pendingPayments)}
            </p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              {data.pendingPayments ? "تحتاج قراراً" : "لا شيء معلّق"}
            </p>
          </Link>
          <Link to="/admin/tickets" className="rounded-lg border border-border bg-card p-5 transition-colors hover:bg-paper-2">
            <p className="text-[12.5px] text-muted-foreground">تذاكر دعم مفتوحة</p>
            <p className="num mt-3 font-display text-[32px] font-semibold leading-none text-foreground">
              {formatNumber(data.openTickets)}
            </p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              {data.openTickets ? "بانتظار فريق الدعم" : "لا تذاكر مفتوحة"}
            </p>
          </Link>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-[12.5px] text-muted-foreground">مدفوعات قيد المراجعة</p>
            <p className="num mt-1.5 font-display text-[26px] font-semibold leading-none text-foreground">
              {formatNumber(data.pendingPayments)}
            </p>
          </div>
          <Chip tone={data.pendingPayments ? "amber" : "neutral"}>
            {data.pendingPayments ? "بانتظار القرار" : "مكتمل"}
          </Chip>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-[12.5px] text-muted-foreground">تذاكر دعم مفتوحة</p>
            <p className="num mt-1.5 font-display text-[26px] font-semibold leading-none text-foreground">
              {formatNumber(data.openTickets)}
            </p>
          </div>
          <Chip tone={data.openTickets ? "amber" : "neutral"}>
            {data.openTickets ? "تحتاج رداً" : "لا تذاكر"}
          </Chip>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-[12.5px] text-muted-foreground">حسابات معلّقة</p>
            <p className="num mt-1.5 font-display text-[26px] font-semibold leading-none text-foreground">
              {formatNumber(data.suspended)}
            </p>
          </div>
          <Chip tone={data.suspended ? "danger" : "emerald"}>{data.suspended ? "متاجر موقوفة" : "لا إيقاف"}</Chip>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Panel className="lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-foreground">آخر المتاجر</h2>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">أحدث {data.recentStores.length} متجراً انضم للمنصة</p>
            </div>
            <Link to="/admin/sellers" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline">
              كل البائعين
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {data.recentStores.length === 0 ? (
              <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">لا يوجد بائعون بعد.</p>
            ) : (
              data.recentStores.map((store) => (
                <div key={store.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper-3 text-[12px] font-semibold text-foreground">
                    {store.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-foreground">{store.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
                      /shop/{store.slug}
                    </p>
                  </div>
                  <div className="hidden items-center gap-2 sm:flex">
                    <Chip tone="neutral" dot={false}>
                      {store.plan_name || "بدون باقة"}
                    </Chip>
                    <span className="text-[11px] text-muted-foreground">{formatDate(store.created_date)}</span>
                  </div>
                  <Chip tone={store.is_suspended ? "danger" : "emerald"}>{store.is_suspended ? "معلّق" : "نشط"}</Chip>
                </div>
              ))
            )}
          </div>
        </Panel>

        <Panel className="lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="font-display text-[15px] font-semibold text-foreground">يحتاج إلى إجراء</h2>
            {attention.length ? <Chip tone="amber">{attention.length}</Chip> : null}
          </div>
          {attention.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-5 py-14 text-center">
              <CheckCircle2 className="h-8 w-8 text-chart-4" strokeWidth={1.2} />
              <p className="text-[13px] font-medium text-foreground">كل شيء تحت السيطرة</p>
              <p className="text-[11.5px] text-muted-foreground">لا مدفوعات معلّقة ولا تذاكر مفتوحة.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {attention.map((row) => (
                <Link
                  key={row.key}
                  to={row.to}
                  params={row.params}
                  className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-paper-2"
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-paper-3 text-foreground">
                    <row.icon className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground">{row.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{row.meta}</p>
                  </div>
                  <span className="shrink-0 rounded-[10px] border border-line-strong px-2.5 py-1 text-[11px] font-medium text-foreground">
                    مراجعة
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}