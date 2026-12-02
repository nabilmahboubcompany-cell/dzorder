import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, CircleDollarSign, Package, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "orders", label: "الطلبات", icon: Package },
  { id: "money", label: "المالية", icon: CircleDollarSign },
  { id: "delivery", label: "التوصيل", icon: Truck },
];

const KPIS = [
  { label: "طلبات اليوم", value: "128", hint: "+18 مقارنة بالأمس" },
  { label: "نسبة التأكيد", value: "86%", hint: "من أصل 149 مكالمة" },
  { label: "قيد التوصيل", value: "74", hint: "3 شركات توصيل" },
  { label: "الربح الصافي", value: "186,400", hint: "دج — هذا الشهر" },
];

const ORDERS = [
  { no: "#00001284", name: "أمينة ب.", wilaya: "سطيف", total: "5,400", status: "مؤكدة", tone: "green" },
  { no: "#00001285", name: "نور هـ.", wilaya: "البليدة", total: "3,900", status: "قيد التأكيد", tone: "amber" },
  { no: "#00001286", name: "كريم ت.", wilaya: "بجاية", total: "7,200", status: "مُسلّمة", tone: "green" },
  { no: "#00001287", name: "سارة م.", wilaya: "وهران", total: "4,100", status: "مرتجع", tone: "red" },
];

const TONES = {
  green: "bg-success/10 text-success",
  amber: "bg-warning/12 text-warning",
  red: "bg-destructive/10 text-destructive",
};

const MONEY = [
  { label: "المحصّل", value: "1,666,000", width: "100%", tone: "bg-foreground/80" },
  { label: "تكلفة السلعة", value: "612,000", width: "62%", tone: "bg-foreground/35" },
  { label: "التوصيل", value: "204,000", width: "38%", tone: "bg-foreground/25" },
  { label: "الإعلانات", value: "255,000", width: "44%", tone: "bg-foreground/18" },
  { label: "الربح الصافي", value: "595,000", width: "56%", tone: "bg-success" },
];

const SHIPMENTS = [
  { no: "#00001284", carrier: "Yalidine", tracking: "yal-4K2D9R", state: "تم الشحن" },
  { no: "#00001285", carrier: "ZR Express", tracking: "zr-7M3P1C", state: "قيد النقل" },
  { no: "#00001286", carrier: "NOEST", tracking: "no-2Q8W5T", state: "تم التسليم" },
];

function OrdersPanel() {
  return (
    <div className="space-y-2">
      {ORDERS.map((order) => (
        <div
          key={order.no}
          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
        >
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-foreground">
              {order.name} · {order.wilaya}
            </p>
            <p className="num text-[10.5px] text-muted-foreground" dir="ltr">
              {order.no}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="num text-[11.5px] font-semibold text-foreground">{order.total} دج</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", TONES[order.tone])}>
              {order.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function MoneyPanel() {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[11.5px] text-muted-foreground">من كل 1,000 دج تحصّلها</p>
        <p className="text-[11.5px] font-semibold text-foreground">يبقى لك 357 دج</p>
      </div>
      <div className="space-y-2.5">
        {MONEY.map((row) => (
          <div key={row.label}>
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="num font-semibold text-foreground">{row.value}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-3">
              <div className={cn("h-full rounded-full", row.tone)} style={{ width: row.width }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DeliveryPanel() {
  return (
    <div className="space-y-2">
      {SHIPMENTS.map((row) => (
        <div key={row.no} className="rounded-lg border border-border bg-card px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="num text-[11.5px] font-semibold text-foreground" dir="ltr">
              {row.no}
            </p>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
              {row.state}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-2 text-[10.5px] text-muted-foreground">
            <Truck className="h-3 w-3" strokeWidth={2} />
            {row.carrier}
            <span className="num" dir="ltr">
              {row.tracking}
            </span>
          </p>
        </div>
      ))}
    </div>
  );
}

const PANELS = { orders: OrdersPanel, money: MoneyPanel, delivery: DeliveryPanel };

export default function DashboardShowcase() {
  const [tab, setTab] = useState("orders");
  const ActivePanel = PANELS[tab];

  return (
    <section aria-label="لوحة تحكم DzOrder" className="border-t border-border bg-paper py-20 lg:py-28">
      <div className="container-page grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">لوحة واحدة</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.2rem)] font-bold leading-[1.14] tracking-tight text-foreground">
            كل يومك في شاشة واحدة
          </h2>
          <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
            الطلبات الجديدة، اللي يستنّاو التأكيد، الشحنات في الطريق، والربح الصافي — تتحدّث في نفس اللحظة اللي
            يتغيّر فيها أي شيء.
          </p>
          <ul className="mt-6 space-y-2.5">
            {[
              "طلبات المتجر وصفحات الهبوط تدخل وحدها بلا إدخال يدوي.",
              "كل تغيير حالة مسجّل باسم صاحبه ووقته.",
              "الربح محسوب بعد السلعة والتوصيل والرتور والإعلان.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2 text-[13px] leading-relaxed text-foreground">
                <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                {line}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
          >
            جرّب اللوحة مجاناً
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="dz-panel-3d overflow-hidden rounded-xl border border-border bg-paper-2">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
                DZ
              </span>
              <p className="text-[12px] font-semibold text-foreground">متجر دار أمينة</p>
            </div>
            <span className="num text-[10.5px] text-muted-foreground">اليوم · 09:41</span>
          </div>

          <div className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
            {KPIS.map((kpi) => (
              <div key={kpi.label} className="bg-card px-3 py-3">
                <p className="text-[10.5px] text-muted-foreground">{kpi.label}</p>
                <p className="num mt-1 font-display text-[19px] font-bold leading-none text-foreground">{kpi.value}</p>
                <p className="mt-1 text-[9.5px] leading-tight text-muted-foreground">{kpi.hint}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-1 border-b border-border bg-card px-3 pt-2">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-t-md px-3 py-2 text-[11.5px] font-medium transition-colors",
                  tab === item.id
                    ? "border-b-2 border-primary text-foreground"
                    : "border-b-2 border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <item.icon className="h-3.5 w-3.5" strokeWidth={2} />
                {item.label}
              </button>
            ))}
          </div>

          <div className="p-3">
            <ActivePanel />
          </div>
        </div>
      </div>
    </section>
  );
}