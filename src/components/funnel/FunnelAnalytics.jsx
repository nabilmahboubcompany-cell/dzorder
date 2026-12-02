import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatMoney } from "@/lib/constants";

// تحليلات المسار: زيارة وطلب وتحويل وإيراد لكل خطوة.
export default function FunnelAnalytics({ analytics }) {
  const steps = analytics?.steps || [];
  const totals = analytics?.totals || { views: 0, orders: 0, revenue: 0 };

  return (
    <Panel>
      <PanelHeader
        title="تحليلات المسار"
        description={`${totals.views} زيارة · ${totals.orders} طلب · ${formatMoney(totals.revenue)}`}
      />
      {steps.length === 0 ? (
        <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">لا توجد بيانات بعد.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="px-3 py-2 text-start font-medium">الخطوة</th>
                <th className="px-3 py-2 text-start font-medium">زيارات</th>
                <th className="px-3 py-2 text-start font-medium">طلبات</th>
                <th className="px-3 py-2 text-start font-medium">تحويل</th>
                <th className="px-3 py-2 text-start font-medium">إيراد</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((step) => (
                <tr key={step.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2 font-medium text-foreground">{step.label}</td>
                  <td className="num px-3 py-2 text-muted-foreground">{step.views}</td>
                  <td className="num px-3 py-2 text-muted-foreground">{step.orders}</td>
                  <td className="num px-3 py-2 text-muted-foreground">{step.conversion}%</td>
                  <td className="num px-3 py-2 text-foreground">{formatMoney(step.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}