import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldBan } from "lucide-react";
import { toast } from "sonner";
import { blockCustomer } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/constants";

export default function SuspiciousList({ rows = [], onChanged }) {
  const block = useServerFn(blockCustomer);
  const mutation = useMutation({
    mutationFn: (row) => block({ data: { phone: row.phone, customer_name: row.customer_name, reason: row.reason } }),
    onSuccess: (result) => {
      toast.success(result.already ? "الرقم محظور مسبقاً" : "تم حظر الرقم");
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحظر"),
  });

  return (
    <div className="divide-y divide-border">
      {rows.map((row) => (
        <div key={row.phone} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="num text-[13px] font-semibold text-foreground" dir="ltr">{row.phone}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {row.customer_name || "بدون اسم"} · {row.orders} طلب · {row.returned} مرتجع · {formatMoney(row.total)}
              {row.last ? ` · ${formatDate(row.last)}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${row.returned > 0 ? "chip-danger" : "chip-warning"}`}>
              {row.reason}
            </span>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-[11.5px]" onClick={() => mutation.mutate(row)} disabled={mutation.isPending}>
              <ShieldBan className="h-3.5 w-3.5" /> حظر
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}