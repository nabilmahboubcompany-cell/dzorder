import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { assignShipmentDriver } from "@/lib/drivers-fns";
import { formatMoney } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ShipmentAssignRow({ shipment, drivers }) {
  const queryClient = useQueryClient();
  const assign = useServerFn(assignShipmentDriver);

  const mutation = useMutation({
    mutationFn: (driverId) => assign({ data: { shipment_id: shipment.id, driver_id: driverId } }),
    onSuccess: () => {
      toast.success("تم إسناد الشحنة للسائق");
      queryClient.invalidateQueries({ queryKey: ["drivers-workspace"] });
    },
    onError: (error) => toast.error(error?.message || "تعذر الإسناد"),
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-50 py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-xs font-medium text-navy-800">
          {shipment.order_number} · {shipment.customer_name}
        </p>
        <p className="text-[11px] text-navy-500">
          {shipment.wilaya_name} · مستحق {formatMoney(shipment.outstanding)}
        </p>
      </div>
      <Select
        value={shipment.driver_id || undefined}
        onValueChange={(value) => mutation.mutate(value)}
        disabled={mutation.isPending}
      >
        <SelectTrigger className="h-8 w-44 text-xs">
          <SelectValue placeholder="إسناد لسائق" />
        </SelectTrigger>
        <SelectContent>
          {drivers.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}