import { formatMoney, formatNumber } from "@/lib/constants";

const PLATFORM_LABEL = { meta: "Meta", tiktok: "TikTok", snapchat: "Snapchat", google: "Google", other: "أخرى" };

export default function CampaignTable({ campaigns = [] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-right text-[13px]">
        <thead className="border-b border-border bg-paper-2 text-[11.5px] text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 font-medium">الحملة</th>
            <th className="px-4 py-2.5 font-medium">المنصة</th>
            <th className="px-4 py-2.5 font-medium">الإنفاق</th>
            <th className="px-4 py-2.5 font-medium">طلبات مسلّمة</th>
            <th className="px-4 py-2.5 font-medium">تكلفة الطلب</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {campaigns.map((row) => (
            <tr key={`${row.campaign}-${row.platform}-${row.landing_slug}`}>
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{row.campaign}</p>
                {row.landing_slug ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">/offer/{row.landing_slug}</p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-amber-600">بدون صفحة مرتبطة</p>
                )}
              </td>
              <td className="px-4 py-3 text-muted-foreground">{PLATFORM_LABEL[row.platform] || row.platform}</td>
              <td className="num px-4 py-3">{formatMoney(row.spend)}</td>
              <td className="num px-4 py-3">{row.delivered === null ? "—" : formatNumber(row.delivered)}</td>
              <td className="num px-4 py-3 font-medium">
                {row.cost_per_delivered === null ? "—" : formatMoney(row.cost_per_delivered)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}