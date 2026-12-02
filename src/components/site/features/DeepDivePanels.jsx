import { AlertTriangle, ArrowDownRight, CheckCircle2, PhoneCall, Truck } from "lucide-react";

const orders = [
  { name: "زبون من وهران", city: "وهران · منزل", total: "4,200 دج", status: "مؤكد", tone: "chip-success" },
  { name: "زبون من سطيف", city: "سطيف · مكتب", total: "2,900 دج", status: "بانتظار التأكيد", tone: "chip-warning" },
  { name: "زبون من بجاية", city: "بجاية · منزل", total: "6,100 دج", status: "مشحون", tone: "chip-info" },
];

export function OrdersPanel() {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-display text-[13px] font-semibold text-foreground">طلبات اليوم</p>
        <span className="chip-neutral rounded-full px-2 py-0.5 text-[10.5px]">مثال توضيحي</span>
      </div>
      <ul className="divide-y divide-border">
        {orders.map((order) => (
          <li key={order.name} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{order.name}</p>
              <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{order.city}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="num text-[12px] font-semibold text-foreground">{order.total}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${order.tone}`}>{order.status}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t border-border bg-paper px-4 py-2.5 text-[10.5px] text-muted-foreground">
        <PhoneCall className="h-3.5 w-3.5 text-primary" /> شاشة التأكيد تفتح المكالمة وتكتب سبب الرفض.
      </div>
    </div>
  );
}

const stock = [
  { name: "منتج بمقاس L", qty: 42, percent: 84, tone: "bg-success" },
  { name: "منتج بمقاس M", qty: 18, percent: 36, tone: "bg-warning" },
  { name: "منتج بلون أسود", qty: 4, percent: 8, tone: "bg-destructive" },
];

export function InventoryPanel() {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-display text-[13px] font-semibold text-foreground">مخزون المتغيرات</p>
        <span className="chip-neutral rounded-full px-2 py-0.5 text-[10.5px]">مثال توضيحي</span>
      </div>
      <ul className="divide-y divide-border">
        {stock.map((row) => (
          <li key={row.name} className="px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-[12px] text-foreground">{row.name}</p>
              <span className="num text-[11.5px] font-semibold text-foreground">{row.qty}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-3">
              <div className={`h-full rounded-full ${row.tone}`} style={{ width: `${row.percent}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 border-t border-border bg-paper px-4 py-2.5 text-[10.5px] text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 text-warning" /> تنبيه تلقائي قبل ما تخلص الكمية.
      </div>
    </div>
  );
}

const finance = [
  { label: "مبيعات مسلّمة", value: "312,000", icon: CheckCircle2, tone: "text-success" },
  { label: "تكلفة المنتجات والتوصيل", value: "−168,000", icon: Truck, tone: "text-muted-foreground" },
  { label: "مصاريف الإعلانات", value: "−42,000", icon: ArrowDownRight, tone: "text-muted-foreground" },
];

export function FinancePanel() {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-display text-[13px] font-semibold text-foreground">الربح الصافي — هذا الشهر</p>
        <span className="chip-neutral rounded-full px-2 py-0.5 text-[10.5px]">مثال توضيحي</span>
      </div>
      <ul className="divide-y divide-border px-4">
        {finance.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 py-3">
            <span className="flex min-w-0 items-center gap-2">
              <row.icon className={`h-3.5 w-3.5 shrink-0 ${row.tone}`} />
              <span className="truncate text-[11.5px] text-muted-foreground">{row.label}</span>
            </span>
            <span className="num shrink-0 text-[11.5px] font-medium text-foreground">{row.value} دج</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-border bg-paper px-4 py-3">
        <span className="text-[12px] font-semibold text-foreground">الصافي</span>
        <span className="num font-display text-[17px] font-bold text-foreground">102,000 دج</span>
      </div>
    </div>
  );
}