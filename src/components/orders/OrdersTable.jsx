import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { formatDate, formatMoney, paymentLabel, paymentStatusMeta } from "@/lib/constants";
import { maskPhone } from "@/lib/plans";
import { StatusBadge } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

export default function OrdersTable({ orders, selected, onToggle, onToggleAll, duplicatePhones = [], canWriteOrders = false }) {
  const allSelected = orders.length > 0 && orders.every((order) => selected.includes(order.id));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-paper-2">
            <tr>
              {canWriteOrders ? <th className="w-10 px-3 py-2.5"><input type="checkbox" checked={allSelected} onChange={() => onToggleAll(!allSelected)} aria-label="تحديد الكل" className="h-4 w-4 accent-brand-600" /></th> : null}
              <th className={HEAD}>رقم الطلب</th>
              <th className={HEAD}>الزبون</th>
              <th className={HEAD}>الولاية</th>
              <th className={HEAD}>الدفع</th>
              <th className={HEAD}>التوصيل</th>
              <th className={HEAD}>الإجمالي</th>
              <th className={HEAD}>الحالة</th>
              <th className={HEAD}>التاريخ</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => {
              const duplicate = duplicatePhones.includes(order.phone);
              const isSelected = selected.includes(order.id);
              return (
                <tr
                  key={order.id}
                  className={isSelected ? "bg-accent/60" : "transition-colors hover:bg-paper-2/70"}
                >
                  {canWriteOrders ? <td className="px-3 py-3 align-middle"><input type="checkbox" checked={isSelected} onChange={() => onToggle(order.id)} aria-label={`تحديد الطلب ${order.order_number}`} className="h-4 w-4 accent-brand-600" /></td> : null}
                  <td className="num whitespace-nowrap px-3 py-3 align-middle text-[12.5px] font-semibold text-foreground">
                    {order.order_number}
                  </td>
                  <td className="px-3 py-3 align-middle">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-medium text-foreground">{order.customer_name}</p>
                      {duplicate ? (
                        <span title="هذا الرقم لديه أكثر من طلب">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                        </span>
                      ) : null}
                    </div>
                    <p className="num mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
                      {order.quota_over ? maskPhone(order.phone) : order.phone}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-middle text-[12px] text-muted-foreground">
                    {order.wilaya_name || "—"}
                  </td>
                  <td className="px-3 py-3 align-middle text-[12px] text-muted-foreground">
                    {paymentLabel(order.payment_method)}
                    {order.payment_status && order.payment_status !== "unpaid" ? (
                      <span
                        className={`mt-1 block w-fit rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${paymentStatusMeta(order.payment_status).tone}`}
                      >
                        {paymentStatusMeta(order.payment_status).label}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 align-middle text-[12px] text-muted-foreground">
                    {order.delivery_company_name || "—"}
                  </td>
                  <td className="num whitespace-nowrap px-3 py-3 align-middle text-[13px] font-semibold text-foreground">
                    {formatMoney(order.total)}
                  </td>
                  <td className="px-3 py-3 align-middle">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-middle text-[11.5px] text-muted-foreground">
                    {formatDate(order.created_date)}
                  </td>
                  <td className="px-3 py-3 align-middle text-left">
                    <Link
                      to="/orders/$orderId"
                      params={{ orderId: order.id }}
                      className="text-[12px] font-semibold text-primary hover:underline"
                    >
                      تفاصيل
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* الهاتف: كل طلب بطاقة قائمة بذاتها بدل جدول عريض */}
      <ul className="divide-y divide-border md:hidden">
        {orders.map((order) => {
          const duplicate = duplicatePhones.includes(order.phone);
          const isSelected = selected.includes(order.id);
          return (
            <li key={order.id} className={cn("p-3", isSelected && "bg-accent/60")}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  {canWriteOrders ? (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggle(order.id)}
                      aria-label={`تحديد الطلب ${order.order_number}`}
                      className="h-4 w-4 shrink-0 accent-brand-600"
                    />
                  ) : null}
                  <Link
                    to="/orders/$orderId"
                    params={{ orderId: order.id }}
                    className="num truncate text-[13px] font-semibold text-foreground"
                  >
                    {order.order_number}
                  </Link>
                </div>
                <StatusBadge status={order.status} className="shrink-0" />
              </div>

              <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
                <p className="truncate text-[13px] font-medium text-foreground">{order.customer_name}</p>
                {duplicate ? (
                  <span title="هذا الرقم لديه أكثر من طلب">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  </span>
                ) : null}
              </div>
              <p className="num text-[11.5px] text-muted-foreground" dir="ltr">
                {order.quota_over ? maskPhone(order.phone) : order.phone}
              </p>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-muted-foreground">
                <span>{order.wilaya_name || "—"}</span>
                <span aria-hidden="true">·</span>
                <span>{paymentLabel(order.payment_method)}</span>
                {order.delivery_company_name ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{order.delivery_company_name}</span>
                  </>
                ) : null}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                <span className="num text-[13px] font-semibold text-foreground">{formatMoney(order.total)}</span>
                <span className="num text-[11px] text-muted-foreground">{formatDate(order.created_date)}</span>
                <Link
                  to="/orders/$orderId"
                  params={{ orderId: order.id }}
                  className="text-[12px] font-semibold text-primary hover:underline"
                >
                  تفاصيل
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}