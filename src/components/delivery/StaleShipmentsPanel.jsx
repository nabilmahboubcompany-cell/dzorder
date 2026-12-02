import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { getStaleShipments, syncCarrierStatuses } from "@/lib/shipment-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function StaleShipmentsPanel() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["stale-shipments"],
    queryFn: () => getStaleShipments(),
  });

  const sync = useMutation({
    mutationFn: () => syncCarrierStatuses(),
    onSuccess: (result) => {
      toast.success(`فُحص ${result.checked} طرداً وتحدّث ${result.updated}`);
      if (result.failures?.length) toast.warning(`${result.failures.length} طرداً تعذّر جلب حالته`);
      queryClient.invalidateQueries({ queryKey: ["stale-shipments"] });
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
    },
    onError: (error) => toast.error(error?.message || "تعذر المزامنة"),
  });

  const stale = data?.stale ?? [];

  return (
    <Card className="mt-4 border-amber-200">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> متابعة {data?.threshold_hours ?? 72} ساعة ({stale.length})
          </CardTitle>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            كل طرد لم تتغيّر حالته خلال المدة، مع السبب وإجراء المزامنة الفورية.
          </p>
        </div>
        <Button size="sm" variant="outline" className="gap-1.5" disabled={sync.isPending} onClick={() => sync.mutate()}>
          {sync.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          مزامنة الحالات
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="grid place-items-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          </div>
        ) : stale.length === 0 ? (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
            لا يوجد طرد متوقف: كل الطرود المتحركة تحدّثت خلال آخر {data?.threshold_hours ?? 72} ساعة.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {stale.map((row) => (
              <li key={row.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link
                    to="/delivery/$shipmentId"
                    params={{ shipmentId: row.id }}
                    className="num text-[13px] font-semibold text-foreground hover:text-brand-700"
                  >
                    {row.order_number} — {row.customer_name}
                  </Link>
                  <p className="text-[11.5px] text-muted-foreground">{row.reason}</p>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="num rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                    {Math.floor(row.hours_stale / 24)} يوم / {row.hours_stale} ساعة
                  </span>
                  <span className="text-muted-foreground">{row.carrier_provider_name || row.tracking_number || "بلا شركة"}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}