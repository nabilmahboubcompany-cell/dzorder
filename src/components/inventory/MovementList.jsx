import { movementMeta, formatDateTime } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function MovementList({ movements }) {
  if (movements.length === 0) {
    return <p className="px-5 py-6 text-sm text-muted-foreground">لا توجد حركات مطابقة.</p>;
  }
  return (
    <div className="divide-y divide-border">
      {movements.map((movement) => {
        const meta = movementMeta(movement.type);
        const positive = ["in", "return", "restore", "release"].includes(movement.type);
        const reference = movement.order_number
          ? `طلب ${movement.order_number}`
          : movement.transfer_ref
            ? `تحويل ${movement.transfer_ref}`
            : "";
        return (
          <div key={movement.id} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-medium text-navy-900">{movement.product_name}</p>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", meta.tone)}>{meta.label}</span>
                {reference ? (
                  <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {reference}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-navy-400">
                {movement.variant_label ? `${movement.variant_label} — ` : ""}
                {movement.reason || "—"}
              </p>
              <p className="text-[11px] text-navy-400">
                {formatDateTime(movement.created_date)}
                {movement.created_by_name ? ` — ${movement.created_by_name}` : ""}
              </p>
            </div>
            <div className="shrink-0 text-left">
              <p className={cn("num text-sm font-bold", positive ? "text-brand-600" : "text-red-500")}>
                {positive ? "+" : "−"}
                {movement.quantity}
              </p>
              <p className="num text-[11px] text-navy-400">
                {movement.stock_before ?? "؟"} ← {movement.stock_after ?? "؟"}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}