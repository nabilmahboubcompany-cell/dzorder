import { Loader2, PackageCheck, Pencil, Trash2 } from "lucide-react";
import { formatMoney, formatDate } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STATUS = {
  draft: { label: "مسودة", tone: "bg-paper-3 text-muted-foreground" },
  ordered: { label: "بانتظار الاستلام", tone: "bg-[#e1ecf8] text-[#2a5f9e]" },
  received: { label: "تم الاستلام", tone: "bg-[#ddf3e7] text-[#17804d]" },
  cancelled: { label: "ملغى", tone: "bg-[#fbe4df] text-[#b23a28]" },
};

const itemsSummary = (items = []) => {
  const head = items
    .slice(0, 2)
    .map((item) => `${item.product_name} ×${item.quantity}`)
    .join(" · ");
  return items.length > 2 ? `${head} +${items.length - 2}` : head;
};

export default function PurchaseOrdersTable({ orders, canWrite, busyId, onEdit, onReceive, onDelete }) {
  return (
    <div className="divide-y divide-border">
      <div className="hidden grid-cols-[110px_1fr_1fr_110px_120px_150px] gap-3 px-4 py-2.5 text-[11px] font-medium text-muted-foreground lg:grid">
        <span>الرقم</span>
        <span>المورد</span>
        <span>البنود</span>
        <span>الإجمالي</span>
        <span>الوصول</span>
        <span className="text-end">إجراءات</span>
      </div>

      {orders.map((order) => {
        const status = STATUS[order.status] || STATUS.ordered;
        const busy = busyId === order.id;
        return (
          <div
            key={order.id}
            className="grid gap-2 px-4 py-3 lg:grid-cols-[110px_1fr_1fr_110px_120px_150px] lg:items-center lg:gap-3"
          >
            <div className="flex items-center justify-between gap-2 lg:block">
              <span className="font-mono text-[12px] font-semibold text-foreground" dir="ltr">
                {order.po_number}
              </span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-medium lg:hidden", status.tone)}>
                {status.label}
              </span>
            </div>

            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">{order.supplier_name || "—"}</p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{itemsSummary(order.items)}</p>
            </div>

            <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
              <span>{order.items_count} بنود</span>
              <span className={cn("hidden rounded-full px-2 py-0.5 text-[10.5px] font-medium lg:inline", status.tone)}>
                {status.label}
              </span>
            </div>

            <span className="num text-[12.5px] font-semibold text-foreground">{formatMoney(order.total)}</span>

            <span className="text-[11.5px] text-muted-foreground">
              {order.received_at ? formatDate(order.received_at) : order.expected_date || "—"}
            </span>

            <div className="flex items-center gap-1.5 lg:justify-end">
              {canWrite && !order.stock_applied && order.status !== "cancelled" ? (
                <Button
                  size="sm"
                  className="h-8 gap-1.5 rounded-md bg-primary px-2.5 text-[11.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                  onClick={() => onReceive(order)}
                  disabled={busy}
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackageCheck className="h-3.5 w-3.5" />}
                  استلام
                </Button>
              ) : null}
              {canWrite && !order.stock_applied ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 rounded-md p-0 text-muted-foreground hover:bg-paper-2 hover:text-foreground"
                  onClick={() => onEdit(order)}
                  aria-label="تعديل"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              ) : null}
              {canWrite && !order.stock_applied ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 rounded-md p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => onDelete(order)}
                  aria-label="حذف"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}