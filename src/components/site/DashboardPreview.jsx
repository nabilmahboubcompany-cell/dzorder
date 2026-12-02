import { ArrowUpRight, Package, Truck, Wallet } from "lucide-react";

const bars = [42, 58, 35, 72, 64, 88, 76];

const rows = [
  { name: "فاطمة ب.", city: "الجزائر", total: "8,400", status: "مؤكد" },
  { name: "ياسين م.", city: "وهران", total: "12,900", status: "قيد التوصيل" },
  { name: "سارة ح.", city: "قسنطينة", total: "5,200", status: "جديد" },
];

const statusTone = {
  مؤكد: "chip-info",
  "قيد التوصيل": "chip-success",
  جديد: "chip-warning",
};

export function DashboardPreview() {
  return (
    <div className="relative">
      <div className="bg-card p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] text-muted-foreground">لوحة المتجر</p>
            <p className="font-display text-[16px] font-semibold text-foreground">متجر النور</p>
          </div>
          <span className="chip-success rounded-full px-2.5 py-0.5 text-[10px] font-medium">مباشر</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { icon: Package, label: "طلبات اليوم", value: "24" },
            { icon: Truck, label: "قيد التوصيل", value: "11" },
            { icon: Wallet, label: "الإيرادات", value: "186ك" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-lg border border-border bg-paper px-2.5 py-2">
              <kpi.icon className="mb-1.5 h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
              <p className="num font-display text-[15px] font-semibold leading-none text-foreground">{kpi.value}</p>
              <p className="mt-1 text-[9.5px] leading-tight text-muted-foreground">{kpi.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-border p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[10.5px] font-medium text-foreground">طلبات آخر 7 أيام</p>
            <span className="flex items-center gap-0.5 text-[10px] font-medium text-primary">
              <ArrowUpRight className="h-3 w-3" /> 18%
            </span>
          </div>
          <div className="flex h-16 items-end gap-1.5">
            {bars.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-[2px] bg-line-strong"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        <div className="mt-2 divide-y divide-border">
          {rows.map((row) => (
            <div key={row.name} className="flex items-center justify-between py-1.5">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-paper-3 text-[9.5px] font-semibold text-foreground">
                  {row.name.charAt(0)}
                </span>
                <div>
                  <p className="text-[10.5px] font-medium leading-tight text-foreground">{row.name}</p>
                  <p className="text-[9.5px] leading-tight text-muted-foreground">{row.city}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="num text-[10.5px] font-semibold text-foreground">{row.total} دج</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-medium ${statusTone[row.status]}`}>
                  {row.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -bottom-5 -left-3 hidden rounded-lg border border-white/10 bg-navy-900 px-3.5 py-2.5 shadow-lift sm:block">
        <p className="text-[9.5px] text-navy-400">طلب جديد من فيسبوك</p>
        <p className="num mt-0.5 text-[12.5px] font-semibold text-navy-50">+3,900 دج</p>
      </div>
    </div>
  );
}