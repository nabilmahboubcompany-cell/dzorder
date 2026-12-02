import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { unblockCustomer } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/constants";

export default function BlockedList({ rows = [], onChanged }) {
  const unblock = useServerFn(unblockCustomer);
  const mutation = useMutation({
    mutationFn: (id) => unblock({ data: { id } }),
    onSuccess: () => {
      toast.success("تم رفع الحظر");
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر رفع الحظر"),
  });

  return (
    <div className="divide-y divide-border">
      {rows.map((row) => (
        <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
              <Ban className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="num text-[13px] font-semibold text-foreground" dir="ltr">{row.phone}</p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {row.customer_name ? `${row.customer_name} · ` : ""}{row.reason || "بدون سبب مسجل"} · {formatDate(row.created_date)}
              </p>
            </div>
          </div>
          <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[11.5px]" onClick={() => mutation.mutate(row.id)} disabled={mutation.isPending}>
            <Trash2 className="h-3.5 w-3.5" /> رفع الحظر
          </Button>
        </div>
      ))}
    </div>
  );
}