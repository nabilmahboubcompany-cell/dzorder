import { Link } from "@tanstack/react-router";
import { formatDate, formatMoney, segmentLabel } from "@/lib/constants";

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

export default function CustomersTable({ customers }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-paper-2">
            <tr>
              <th className={HEAD}>الزبون</th>
              <th className={HEAD}>الولاية</th>
              <th className={HEAD}>الطلبات</th>
              <th className={HEAD}>مسلّمة</th>
              <th className={HEAD}>ملغاة</th>
              <th className={HEAD}>الإنفاق</th>
              <th className={HEAD}>LTV</th>
              <th className={HEAD}>آخر طلب</th>
              <th className={HEAD}>الشرائح</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {customers.map((customer) => (
              <tr key={customer.id} className="transition-colors hover:bg-paper-2/70">
                <td className="px-3 py-3 align-middle">
                  <Link
                    to="/customers/$customerId"
                    params={{ customerId: customer.id }}
                    className="text-[13px] font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {customer.full_name}
                  </Link>
                  <p className="num mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
                    {customer.phone}
                  </p>
                  {customer.tags?.length ? (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {customer.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-border bg-paper-2 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </td>
                <td className="whitespace-nowrap px-3 py-3 align-middle text-[12px] text-muted-foreground">
                  {customer.wilaya_name || "—"}
                </td>
                <td className="num px-3 py-3 align-middle text-[12.5px] font-semibold text-foreground">
                  {customer.orders_count}
                </td>
                <td className="num px-3 py-3 align-middle text-[12.5px] text-accent-foreground">
                  {customer.delivered_count}
                </td>
                <td
                  className={`num px-3 py-3 align-middle text-[12.5px] ${
                    customer.cancelled_count ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {customer.cancelled_count}
                </td>
                <td className="num whitespace-nowrap px-3 py-3 align-middle text-[13px] font-semibold text-foreground">
                  {formatMoney(customer.total_spent)}
                </td>
                <td className="num whitespace-nowrap px-3 py-3 align-middle text-[12.5px] text-muted-foreground">
                  {customer.ltv == null ? "—" : formatMoney(customer.ltv)}
                </td>
                <td className="whitespace-nowrap px-3 py-3 align-middle text-[11.5px] text-muted-foreground">
                  {formatDate(customer.last_order_date)}
                </td>
                <td className="px-3 py-3 align-middle">
                  <div className="flex flex-wrap gap-1">
                    {customer.segments.slice(0, 2).map((item) => (
                      <span
                        key={item}
                        className="whitespace-nowrap rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground"
                      >
                        {segmentLabel(item)}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3 align-middle text-left">
                  <Link
                    to="/customers/$customerId"
                    params={{ customerId: customer.id }}
                    className="text-[12px] font-semibold text-primary hover:underline"
                  >
                    الملف
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}