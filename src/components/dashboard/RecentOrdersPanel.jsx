import { Link } from "@tanstack/react-router";
import { ArrowLeft, Inbox } from "lucide-react";
import { Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import { formatDateTime, formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Latest orders — table on desktop, stacked cards on phones. */
export default function RecentOrdersPanel({ orders = [], className }) {
  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="أحدث الطلبات"
        description="آخر الطلبات المسجلة"
        action={
          <Link to="/orders" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline">
            عرض الكل <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        }
      />
      {orders.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-12 text-center">
          <Inbox className="h-7 w-7 text-muted-foreground/50" strokeWidth={1.5} />
          <p className="text-[13px] text-muted-foreground">لا توجد طلبات بعد.</p>
          <Link to="/orders/new" className="text-[12px] font-medium text-primary hover:underline">
            تسجيل أول طلب
          </Link>
        </div>
      ) : (
        <>
          <div className="hidden border-b border-border bg-paper-2 px-5 py-2.5 text-[11.5px] font-semibold text-muted-foreground sm:grid sm:grid-cols-[1fr_1.3fr_0.8fr_0.9fr_1fr_0.9fr] sm:gap-3">
            <span>الرقم</span>
            <span>الزبون</span>
            <span>الولاية</span>
            <span>المبلغ</span>
            <span>الحالة</span>
            <span>التاريخ</span>
          </div>
          <div className="divide-y divide-border">
            {orders.map((order) => (
              <Link
                key={order.id}
                to="/orders/$orderId"
                params={{ orderId: order.id }}
                className="block px-4 py-3 transition-colors hover:bg-paper-2 sm:grid sm:grid-cols-[1fr_1.3fr_0.8fr_0.9fr_1fr_0.9fr] sm:items-center sm:gap-3 sm:px-5"
              >
                <div className="flex items-center justify-between gap-2 sm:block">
                  <span className="num text-[12.5px] font-semibold text-foreground">{order.order_number}</span>
                  <span className="num text-[13px] font-semibold text-foreground sm:hidden">{formatMoney(order.total)}</span>
                </div>
                <span className="mt-0.5 block min-w-0 truncate text-[13px] text-foreground sm:mt-0">{order.customer_name}</span>
                <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground sm:mt-0 sm:text-[12px]">
                  {order.wilaya_name || "—"}
                </span>
                <span className="hidden text-[13px] font-semibold text-foreground sm:block num">{formatMoney(order.total)}</span>
                <span className="mt-2 flex items-center justify-between gap-2 sm:mt-0 sm:justify-self-start">
                  <StatusBadge status={order.status} />
                  <span className="text-[11px] text-muted-foreground sm:hidden">{formatDateTime(order.created_date)}</span>
                </span>
                <span className="hidden text-[11.5px] text-muted-foreground sm:block">{formatDateTime(order.created_date)}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}