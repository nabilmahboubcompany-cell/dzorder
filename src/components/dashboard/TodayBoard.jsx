import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, Boxes, ClipboardCheck, ClipboardList,
  Loader2, PackageX, PlusCircle, ShieldAlert, Truck, UsersRound,
} from "lucide-react";
import { getTodayBoard } from "@/lib/today-fns";
import { formatMoney, formatNumber } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const SHORTCUTS = [
  { to: "/orders/new", label: "طلب جديد", icon: PlusCircle },
  { to: "/orders/confirm", label: "تأكيد", icon: ClipboardCheck },
  { to: "/orders/intervention", label: "تدخل", icon: ShieldAlert },
  { to: "/products/new", label: "منتج", icon: Boxes },
  { to: "/my-day", label: "عملي اليوم", icon: ClipboardList },
];

function Delta({ value }) {
  if (!Number.isFinite(value)) return null;
  const up = value >= 0;
  return (
    <span className={cn("num inline-flex items-center gap-0.5 text-[11px] font-semibold", up ? "text-primary" : "text-destructive")}>
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {Math.abs(value)}%
    </span>
  );
}

function MiniStat({ label, today, yesterday, change, money }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="text-[11.5px] text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className="num font-display text-[22px] font-bold leading-none text-foreground">
          {money ? formatMoney(today) : formatNumber(today)}
        </p>
        <Delta value={change} />
      </div>
      <p className="num mt-1 text-[10.5px] text-muted-foreground">
        أمس: {money ? formatMoney(yesterday) : formatNumber(yesterday)}
      </p>
    </div>
  );
}

export default function TodayBoard() {
  const fetchBoard = useServerFn(getTodayBoard);
  const { data, isLoading } = useQuery({ queryKey: ["today-board"], queryFn: () => fetchBoard(), staleTime: 60_000 });

  if (isLoading) {
    return (
      <div className="grid place-items-center rounded-lg border border-border bg-card py-10">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MiniStat label="طلبات اليوم" today={data.comparison.orders.today} yesterday={data.comparison.orders.yesterday} change={data.comparison.orders.change} />
        {data.comparison.revenue ? (
          <MiniStat label="إيرادات اليوم" today={data.comparison.revenue.today} yesterday={data.comparison.revenue.yesterday} change={data.comparison.revenue.change} money />
        ) : null}
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11.5px] text-muted-foreground">مهامي المعلقة</p>
          <p className="num mt-1 font-display text-[22px] font-bold leading-none text-foreground">{formatNumber(data.tasks.mine)}</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground">{data.tasks.due_today} اليوم · {data.tasks.overdue} متأخرة</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11.5px] text-muted-foreground">تحتاج تدخل</p>
          <p className="num mt-1 font-display text-[22px] font-bold leading-none text-foreground">{formatNumber(data.intervention.total)}</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground">{data.intervention.stale} راكدة 24 ساعة</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Panel>
          <PanelHeader
            title="مهام معلقة"
            description="مهامك المستحقة"
            action={<Link to="/my-day" className="text-[11px] font-semibold text-primary hover:underline">الكل</Link>}
          />
          {data.tasks.list.length === 0 ? (
            <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">لا مهام معلقة.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.tasks.list.map((task) => (
                <li key={task.id} className="flex items-center gap-2 px-4 py-2">
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", task.priority === "urgent" ? "bg-destructive" : task.priority === "high" ? "bg-amber-500" : "bg-primary/60")} />
                  <p className="min-w-0 flex-1 truncate text-[11.5px] text-foreground">{task.title}</p>
                  {task.due_date ? <span className="num text-[10px] text-muted-foreground">{task.due_date.slice(5, 10)}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="طلبات تحتاج تدخل"
            description="تأكيد متأخر أو مرفوض"
            action={<Link to="/orders/intervention" className="text-[11px] font-semibold text-primary hover:underline">فتح</Link>}
          />
          <div className="divide-y divide-border">
            {[
              { label: "بانتظار التأكيد", value: data.intervention.pending_confirm, icon: ClipboardList },
              { label: "مرفوضة", value: data.intervention.rejected, icon: AlertTriangle },
              { label: "بلا جواب", value: data.intervention.no_answer, icon: Truck },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-2">
                <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <row.icon className="h-3.5 w-3.5" /> {row.label}
                </span>
                <span className="num text-[12.5px] font-semibold text-foreground">{formatNumber(row.value)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="الفريق اليوم"
            description="الورديات والأدوار"
            action={<Link to="/team/performance" className="text-[11px] font-semibold text-primary hover:underline">الأداء</Link>}
          />
          {data.team.length === 0 ? (
            <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">لا أعضاء فريق بعد.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.team.map((member) => (
                <li key={member.id} className="flex items-center gap-2 px-4 py-2">
                  <UsersRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <p className="min-w-0 flex-1 truncate text-[11.5px] text-foreground">{member.name}</p>
                  <span className="num text-[10px] text-muted-foreground">
                    {member.shift ? `${member.shift.start_time}—${member.shift.end_time}` : "بلا وردية"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHeader
            title="تنبيهات المخزون"
            description={`منتجات بمخزون ≤ ${data.low_stock_threshold}`}
            action={<Link to="/inventory" className="text-[11px] font-semibold text-primary hover:underline">المخزون</Link>}
          />
          {data.low_stock.length === 0 ? (
            <p className="flex items-center justify-center gap-1.5 px-4 py-6 text-center text-[11.5px] text-muted-foreground">
              <PackageX className="h-3.5 w-3.5" /> كل المنتجات بمخزون كافٍ.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.low_stock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-2 px-4 py-2">
                  <Link
                    to="/products/$productId"
                    params={{ productId: product.id }}
                    className="min-w-0 flex-1 truncate text-[11.5px] text-foreground hover:text-primary"
                  >
                    {product.name}
                  </Link>
                  <span className={cn("num rounded-full px-2 py-0.5 text-[10.5px] font-semibold", product.stock_quantity <= 0 ? "chip-danger" : "chip-warning")}>
                    {product.stock_quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="اختصارات سريعة" description="أكثر الإجراءات تكراراً" />
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
            {SHORTCUTS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-paper-2 px-2 py-3 text-center transition-colors hover:border-primary/50 hover:text-primary"
              >
                <item.icon className="h-4 w-4" strokeWidth={1.75} />
                <span className="text-[11px] font-medium">{item.label}</span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}