import { Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import { formatDateTime } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function ActivityPanel({ items = [], className }) {
  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader title="آخر النشاطات" description="تغييرات حالات الطلبات" />
      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          لا يوجد نشاط بعد.
        </div>
      ) : (
        <div className="px-4 py-4 sm:px-5">
          <ol className="relative space-y-4 border-r border-border ps-4">
            {items.slice(0, 10).map((item) => (
              <li key={item.id} className="relative">
                <span className="absolute -right-[21px] top-1 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />
                <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-foreground">
                  تغيير حالة إلى <StatusBadge status={item.to_status} />
                </p>
                {item.note ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{item.note}</p> : null}
                <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(item.created_date)}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Panel>
  );
}