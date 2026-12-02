import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { formatNumber } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { usageTone } from "@/components/settings/shared";

const STATUS_LABEL = { trial: "فترة تجريبية", active: "نشط", expired: "منتهٍ", cancelled: "ملغى", pending: "بانتظار الدفع" };

function UsageRow({ label, used, limit }) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const warn = limit > 0 && percent >= 80;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[12.5px]">
        <span className="font-medium text-foreground">{label}</span>
        <span className={warn ? "num font-semibold text-amber-600" : "num text-muted-foreground"}>
          {formatNumber(used)} / {limit > 0 ? formatNumber(limit) : "غير محدود"}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-paper-3">
        <div className={`h-full rounded-full ${usageTone(percent)}`} style={{ width: `${limit > 0 ? percent : 4}%` }} />
      </div>
      {warn ? (
        <p className="flex items-center gap-1 text-[11px] text-amber-600">
          <AlertTriangle className="h-3 w-3" /> بلغت {percent}% من حد الخطة
        </p>
      ) : null}
    </div>
  );
}

export default function PlanBillingTab({ hub }) {
  const plan = hub?.plan;
  const usage = hub?.usage || {};
  const subscription = hub?.subscription;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Panel>
        <PanelHeader
          title="استهلاك الخطة"
          description="يُحسب الطلبات المحتجزة والطلبات التجريبية خارج الحد"
          action={
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/billing">
                ترقية الخطة <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
        <div className="space-y-5 p-4 sm:p-5">
          <UsageRow label="الطلبات هذا الشهر" used={usage.orders || 0} limit={plan?.max_orders_per_month || 0} />
          <UsageRow label="المنتجات" used={usage.products || 0} limit={plan?.max_products || 0} />
          <UsageRow label="صفحات الهبوط" used={usage.landings || 0} limit={plan?.max_landings || 0} />
          <UsageRow label="مقاعد الفريق" used={usage.seats || 0} limit={plan?.max_seats || 0} />
          <UsageRow label="المتاجر" used={1} limit={plan?.max_stores || 1} />
        </div>
      </Panel>

      <Panel className="h-fit">
        <PanelHeader title="اشتراكك" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="rounded-lg border border-border bg-paper-2/50 p-4">
            <p className="text-[11.5px] text-muted-foreground">الخطة الحالية</p>
            <p className="mt-1 font-display text-[20px] font-bold text-foreground">{plan?.name || "لا توجد خطة نشطة"}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
              {STATUS_LABEL[subscription?.status] || "غير معروف"}
              {subscription?.period_end ? ` · تنتهي ${new Date(subscription.period_end).toLocaleDateString("ar-DZ")}` : ""}
            </p>
          </div>
          <div className="rounded-lg border border-border p-4 text-[11.5px] leading-relaxed text-muted-foreground">
            عند بلوغ 80% من أي حد يظهر تحذير هنا وفي لوحة التحكم. الترقية تفتح حدودًا أعلى فورًا دون فقدان بياناتك.
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link to="/billing">إدارة الفوترة والفواتير</Link>
          </Button>
        </div>
      </Panel>
    </div>
  );
}