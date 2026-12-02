import { BarChart3, Bell, LayoutGrid, Package, Search, Settings, ShoppingBag, Truck, Wallet } from "lucide-react";

const kpis = [
  { label: "الكاش المحصّل اليوم", value: "84,500 دج", icon: Wallet, accent: true },
  { label: "للتأكيد", value: "5", icon: Bell },
  { label: "عند شركات التوصيل", value: "18", icon: Truck },
  { label: "نسبة التسليم 7 أيام", value: "81%", icon: BarChart3 },
];

const rows = [
  { id: "1048", name: "أمينة ب.", wilaya: "وهران", status: "في الطريق", tone: "chip-info", total: "5,400" },
  { id: "1047", name: "ياسين ت.", wilaya: "سطيف", status: "تم التسليم", tone: "chip-success", total: "6,900" },
  { id: "1046", name: "لينة ك.", wilaya: "بجاية", status: "عند الشركة", tone: "chip-neutral", total: "3,200" },
  { id: "1045", name: "سفيان م.", wilaya: "قسنطينة", status: "مؤكد", tone: "chip-warning", total: "12,600" },
];

export default function AppPreview() {
  return (
    <div className="relative pb-10 sm:pb-14">
      <div className="overflow-hidden rounded-xl border border-line-strong bg-card shadow-[0_40px_100px_-55px_rgba(11,38,30,0.45)]">
        <div className="flex items-center gap-2 border-b border-border bg-paper-2 px-3 py-2">
          <span className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-line-strong" />
            <span className="h-2 w-2 rounded-full bg-line-strong" />
            <span className="h-2 w-2 rounded-full bg-line-strong" />
          </span>
          <span className="mx-auto flex items-center gap-1.5 rounded-md bg-card px-3 py-1 text-[10px] text-muted-foreground" dir="ltr">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            admin.dzorder.app/orders
          </span>
          <span className="rounded bg-accent px-2 py-1 text-[9px] font-medium text-accent-foreground">معاينة توضيحية</span>
        </div>

        <div className="flex">
          <div className="hidden w-12 shrink-0 flex-col items-center gap-3 bg-rail py-3 sm:flex">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
              D
            </span>
            {[LayoutGrid, ShoppingBag, Package, Truck, Wallet, Settings].map((Icon, index) => (
              <Icon
                key={index}
                className={index === 1 ? "h-4 w-4 text-primary" : "h-4 w-4 text-rail-muted"}
                strokeWidth={1.6}
              />
            ))}
          </div>

          <div className="min-w-0 flex-1 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] text-muted-foreground">لوحة المتجر</p>
                <p className="font-display text-[14px] font-semibold text-foreground">متجر النور</p>
              </div>
              <span className="flex items-center gap-1 rounded-md border border-border bg-paper px-2 py-1 text-[9.5px] text-muted-foreground">
                <Search className="h-3 w-3" /> طلب رقم أو هاتف
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className={`rounded-md border px-2.5 py-2 ${
                    kpi.accent ? "border-primary/25 bg-accent" : "border-border bg-paper"
                  }`}
                >
                  <kpi.icon
                    className={`mb-1.5 h-3.5 w-3.5 ${kpi.accent ? "text-primary" : "text-muted-foreground"}`}
                    strokeWidth={1.6}
                  />
                  <p className="num font-display text-[13px] font-bold leading-none text-foreground">{kpi.value}</p>
                  <p className="mt-1 text-[9px] leading-tight text-muted-foreground">{kpi.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-2 overflow-hidden rounded-md border border-border">
              <div className="hidden grid-cols-[1.5fr_1fr_1fr_auto] gap-2 border-b border-border bg-paper-2 px-2.5 py-1.5 text-[9px] font-medium text-muted-foreground sm:grid">
                <span>الطلب</span>
                <span>الولاية</span>
                <span>الحالة</span>
                <span>المجموع</span>
              </div>
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-2 border-b border-border px-2.5 py-1.5 last:border-0 sm:grid-cols-[1.5fr_1fr_1fr_auto]"
                >
                  <span className="truncate text-[10px] font-medium text-foreground">
                    <span className="num text-muted-foreground" dir="ltr">
                      #{row.id}
                    </span>{" "}
                    · {row.name}
                  </span>
                  <span className="hidden truncate text-[10px] text-muted-foreground sm:block">{row.wilaya}</span>
                  <span className={`hidden w-fit rounded-full px-1.5 py-0.5 text-[8.5px] font-medium sm:block ${row.tone}`}>
                    {row.status}
                  </span>
                  <span className="num text-[10px] font-semibold text-foreground">{row.total} دج</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dz-float absolute -bottom-4 -end-3 hidden w-[168px] rounded-xl border border-line-strong bg-card p-2 shadow-lift sm:block lg:-end-8">
        <div className="grid h-16 place-items-center rounded-md bg-paper-3">
          <ShoppingBag className="h-6 w-6 text-line-strong" strokeWidth={1.4} />
        </div>
        <p className="mt-1.5 truncate text-[10px] font-semibold text-foreground">ساعة جنيف الكلاسيكية</p>
        <p className="num text-[10.5px] font-bold text-foreground">4,800 دج</p>
        <div className="mt-1.5 space-y-1">
          <div className="rounded border border-border px-1.5 py-1 text-[8.5px] text-muted-foreground">الاسم الكامل</div>
          <div className="rounded border border-border px-1.5 py-1 text-[8.5px] text-muted-foreground" dir="ltr">
            0550 00 00 00
          </div>
        </div>
        <div className="mt-1.5 rounded bg-primary py-1 text-center text-[9px] font-semibold text-primary-foreground">
          اطلب الآن · الدفع عند الاستلام
        </div>
      </div>
    </div>
  );
}