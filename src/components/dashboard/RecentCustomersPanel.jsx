import { Link } from "@tanstack/react-router";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

export default function RecentCustomersPanel({ customers = [], className }) {
  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="أحدث الزبائن"
        action={
          <Link to="/customers" className="text-[12px] font-medium text-primary hover:underline">
            الكل
          </Link>
        }
      />
      {customers.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          لا يوجد زبائن بعد.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {customers.map((customer) => (
            <Link
              key={customer.id}
              to="/customers/$customerId"
              params={{ customerId: customer.id }}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-paper-2 sm:px-5"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-semibold text-accent-foreground">
                {(customer.full_name || "?").slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{customer.full_name}</p>
                <p className="num truncate text-[11px] text-muted-foreground" dir="ltr">
                  {customer.phone}
                </p>
              </div>
              <span className="num shrink-0 text-[11px] text-muted-foreground">{customer.orders_count} طلب</span>
            </Link>
          ))}
        </div>
      )}
    </Panel>
  );
}