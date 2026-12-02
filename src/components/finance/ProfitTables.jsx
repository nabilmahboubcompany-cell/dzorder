import { useState } from "react";
import { Download } from "lucide-react";
import { EmptyState, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { downloadCsv, formatDate, formatMoney, formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";
const CELL = "num whitespace-nowrap px-3 py-2.5 text-[12.5px]";

const TABS = [
  { key: "orders", label: "لكل طلب" },
  { key: "campaigns", label: "لكل حملة" },
  { key: "products", label: "لكل منتج" },
  { key: "wilayas", label: "لكل ولاية" },
];

const PLATFORM_LABEL = { meta: "Meta", tiktok: "TikTok", snapchat: "Snapchat", google: "Google", other: "أخرى" };

const money = (value) => (value === null || value === undefined ? "—" : formatMoney(value));

function ProfitBadge({ value }) {
  if (value === null || value === undefined) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn("font-semibold", value >= 0 ? "text-accent-foreground" : "text-destructive")}>{formatMoney(value)}</span>
  );
}

export default function ProfitTables({ orders = [], campaigns = [], products = [], wilayas = [] }) {
  const [tab, setTab] = useState("orders");

  const exportCsv = () => {
    if (tab === "orders") {
      return downloadCsv(
        `profit-orders-${new Date().toISOString().slice(0, 10)}.csv`,
        orders.map((row) => [
          row.order_number,
          row.customer_name,
          row.wilaya,
          row.delivered_at,
          row.collected,
          row.purchase_cost,
          row.net_delivery,
          row.per_order_cost,
          row.refund,
          row.ad_cost,
          row.after_ads,
        ]),
        ["الطلب", "الزبون", "الولاية", "التاريخ", "المحصّل", "سعر الشراء", "التوصيل الصافي", "تكاليف/طلب", "مرتجع", "حصة الإعلان", "الربح بعد الإعلان"],
      );
    }
    if (tab === "campaigns") {
      return downloadCsv(
        `profit-campaigns-${new Date().toISOString().slice(0, 10)}.csv`,
        campaigns.map((row) => [
          PLATFORM_LABEL[row.platform] || row.platform,
          row.campaign,
          row.landing_slug,
          row.spend,
          row.delivered ?? "",
          row.collected,
          row.cost_per_delivered ?? "",
          row.roas ?? "",
          row.net_profit ?? "",
        ]),
        ["المنصة", "الحملة", "صفحة الهبوط", "الإنفاق (دج)", "طلبات مسلّمة", "المحصّل", "تكلفة الطلب", "ROAS", "الربح الصافي"],
      );
    }
    if (tab === "products") {
      return downloadCsv(
        `profit-products-${new Date().toISOString().slice(0, 10)}.csv`,
        products.map((row) => [row.name, row.quantity, row.revenue, row.cost, row.profit_before_ads, row.break_even_ad]),
        ["المنتج", "الكمية", "الإيراد", "تكلفة الشراء", "ربح قبل الإعلان", "أقصى تكلفة إعلان"],
      );
    }
    return downloadCsv(
      `profit-wilayas-${new Date().toISOString().slice(0, 10)}.csv`,
      wilayas.map((row) => [row.wilaya, row.orders, row.collected, row.purchaseCost, row.netDelivery, row.beforeAds]),
      ["الولاية", "الطلبات", "المحصّل", "سعر الشراء", "التوصيل الصافي", "الربح قبل الإعلان"],
    );
  };

  return (
    <Panel>
      <PanelHeader
        title="الربح الصافي حسب البعد"
        description="نفس المعادلة مطبّقة على كل طلب وكل حملة وكل منتج وكل ولاية"
        action={
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
        }
      />

      <div className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
              tab === item.key ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-paper-2",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "orders" ? (
        orders.length === 0 ? (
          <EmptyState title="لا طلبات مسلّمة في هذه الفترة" description="اختر فترة أخرى أو سلّم طلباتك لتظهر هنا." />
        ) : (
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>الطلب</th>
                  <th className={HEAD}>الولاية</th>
                  <th className={HEAD}>المحصّل</th>
                  <th className={HEAD}>الشراء</th>
                  <th className={HEAD}>توصيل صافٍ</th>
                  <th className={HEAD}>تكاليف/طلب</th>
                  <th className={HEAD}>الإعلان</th>
                  <th className={HEAD}>الربح</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((row) => (
                  <tr key={row.id} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5">
                      <p className="text-[12.5px] font-medium text-foreground">{row.order_number}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {row.customer_name} · {formatDate(row.delivered_at)}
                      </p>
                    </td>
                    <td className={cn(CELL, "text-muted-foreground")}>{row.wilaya}</td>
                    <td className={CELL}>{money(row.collected)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{money(row.purchase_cost)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{money(row.net_delivery)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{money(row.per_order_cost)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{money(row.ad_cost)}</td>
                    <td className={CELL}>
                      <ProfitBadge value={row.after_ads} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      {tab === "campaigns" ? (
        campaigns.length === 0 ? (
          <EmptyState title="لا إنفاق إعلاني مسجّل" description="اربط حساب إعلاني أو سجّل إنفاق حملة لتظهر أرباحها هنا." />
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>الحملة</th>
                  <th className={HEAD}>الإنفاق</th>
                  <th className={HEAD}>مسلّم</th>
                  <th className={HEAD}>تكلفة الطلب</th>
                  <th className={HEAD}>المحصّل</th>
                  <th className={HEAD}>ROAS</th>
                  <th className={HEAD}>الربح الصافي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {campaigns.map((row) => (
                  <tr key={`${row.platform}-${row.campaign}-${row.landing_slug}`} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5">
                      <p className="text-[12.5px] font-medium text-foreground">{row.campaign}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {PLATFORM_LABEL[row.platform] || row.platform}
                        {row.landing_slug ? ` · /offer/${row.landing_slug}` : " · بلا صفحة هبوط مرتبطة"}
                      </p>
                    </td>
                    <td className={CELL}>{formatMoney(row.spend)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{row.delivered ?? "—"}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{money(row.cost_per_delivered)}</td>
                    <td className={CELL}>{money(row.collected)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{row.roas ? `${row.roas}x` : "—"}</td>
                    <td className={CELL}>
                      <ProfitBadge value={row.net_profit} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      {tab === "products" ? (
        products.length === 0 ? (
          <EmptyState title="لا منتجات مبيعة في هذه الفترة" description="تُبنى أرباح المنتجات من بنود الطلبات المسلّمة." />
        ) : (
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>المنتج</th>
                  <th className={HEAD}>الكمية</th>
                  <th className={HEAD}>الإيراد</th>
                  <th className={HEAD}>الشراء</th>
                  <th className={HEAD}>ربح قبل الإعلان</th>
                  <th className={HEAD}>أقصى تكلفة إعلان/قطعة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((row) => (
                  <tr key={row.product_id || row.name} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5 text-[12.5px] font-medium text-foreground">{row.name}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatNumber(row.quantity)}</td>
                    <td className={CELL}>{formatMoney(row.revenue)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatMoney(row.cost)}</td>
                    <td className={CELL}>
                      <ProfitBadge value={row.profit_before_ads} />
                    </td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatMoney(row.break_even_ad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      {tab === "wilayas" ? (
        wilayas.length === 0 ? (
          <EmptyState title="لا بيانات ولايات" description="تُجمَّع أرباح الولايات من الطلبات المسلّمة." />
        ) : (
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
                <tr>
                  <th className={HEAD}>الولاية</th>
                  <th className={HEAD}>الطلبات</th>
                  <th className={HEAD}>المحصّل</th>
                  <th className={HEAD}>الشراء</th>
                  <th className={HEAD}>توصيل صافٍ</th>
                  <th className={HEAD}>ربح قبل الإعلان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {wilayas.map((row) => (
                  <tr key={row.wilaya} className="hover:bg-paper-2/70">
                    <td className="px-3 py-2.5 text-[12.5px] font-medium text-foreground">{row.wilaya}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatNumber(row.orders)}</td>
                    <td className={CELL}>{formatMoney(row.collected)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatMoney(row.purchaseCost)}</td>
                    <td className={cn(CELL, "text-muted-foreground")}>{formatMoney(row.netDelivery)}</td>
                    <td className={CELL}>
                      <ProfitBadge value={row.beforeAds} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </Panel>
  );
}