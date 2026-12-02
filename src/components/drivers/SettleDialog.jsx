import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { createDriverSettlement } from "@/lib/drivers-fns";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function SettleDialog({ open, onOpenChange, driver, shipments, onDone }) {
  const settle = useServerFn(createDriverSettlement);
  const commission = shipments.reduce((sum, item) => sum + item.driver_commission, 0);
  const collected = shipments.reduce((sum, item) => sum + item.outstanding, 0);
  const net = Math.max(0, collected - commission);

  const mutation = useMutation({
    mutationFn: () =>
      settle({
        data: {
          driver_id: driver.id,
          shipment_ids: shipments.map((item) => item.id),
        },
      }),
    onSuccess: () => {
      toast.success("تم تسجيل التسوية");
      onOpenChange(false);
      onDone();
    },
    onError: (error) => toast.error(error?.message || "تعذر تسجيل التسوية"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>تسوية الكاش — {driver?.name}</DialogTitle>
        </DialogHeader>

        <div className="max-h-64 space-y-1.5 overflow-y-auto">
          {shipments.map((shipment) => (
            <div key={shipment.id} className="flex items-center justify-between rounded-lg border border-navy-100 px-3 py-2 text-xs">
              <span className="text-navy-700">
                {shipment.order_number} · {shipment.customer_name}
              </span>
              <span className="num font-semibold text-navy-900">{formatMoney(shipment.outstanding)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1 rounded-xl bg-navy-50 p-3 text-sm">
          <div className="flex justify-between text-navy-600">
            <span>الكاش المحصّل</span>
            <span className="num">{formatMoney(collected)}</span>
          </div>
          <div className="flex justify-between text-navy-600">
            <span>عمولة السائق</span>
            <span className="num">-{formatMoney(commission)}</span>
          </div>
          <div className="flex justify-between border-t border-navy-200 pt-1 font-bold text-navy-900">
            <span>المبلغ المستلم من السائق</span>
            <span className="num">{formatMoney(net)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            className="gap-2 bg-brand-600 hover:bg-brand-700"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !shipments.length}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
            تأكيد التسوية
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}