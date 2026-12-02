import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Loader2, PackageCheck, RefreshCw, Truck } from "lucide-react";
import { cancelShipment, confirmShipment, syncCarrierStatuses } from "@/lib/shipment-fns";
import { carrierProviderName } from "@/lib/carriers/providers";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function CarrierShipmentPanel({ shipment, onChanged }) {
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["shipment", shipment.id] });
    queryClient.invalidateQueries({ queryKey: ["delivery"] });
    queryClient.invalidateQueries({ queryKey: ["stale-shipments"] });
    onChanged?.();
  };

  const confirm = useMutation({
    mutationFn: () => confirmShipment({ data: { id: shipment.id } }),
    onSuccess: (result) => {
      toast.success(`أُنشئ الطرد لدى الشركة — التتبع ${result.shipment.tracking_number}`);
      if (result.order_warning) toast.warning(result.order_warning);
      refresh();
    },
    onError: (error) => {
      toast.error(error?.message || "تعذر إنشاء الطرد لدى الشركة");
      refresh();
    },
  });

  const cancel = useMutation({
    mutationFn: () => cancelShipment({ data: { id: shipment.id, reason } }),
    onSuccess: (result) => {
      toast.success(result.carrier_deleted ? "حُذف الطرد لدى الشركة وأُلغي محلياً" : "أُلغي الطرد");
      if (result.stock_released) toast.success("أُعيد المخزون المحجوز للطلب");
      if (result.order_warning) toast.warning(result.order_warning);
      setCancelOpen(false);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الإلغاء"),
  });

  const sync = useMutation({
    mutationFn: () => syncCarrierStatuses(),
    onSuccess: (result) => {
      toast.success(`فُحص ${result.checked} طرداً وتحدّث ${result.updated}`);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر المزامنة"),
  });

  const providerName = shipment.carrier_provider ? carrierProviderName(shipment.carrier_provider) : "";
  const needsConfirm = !shipment.tracking_number && !["delivered", "cancelled"].includes(shipment.status);
  const canCancel = !["delivered", "cancelled"].includes(shipment.status);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Truck className="h-4 w-4 text-brand-600" /> الطرد لدى شركة التوصيل
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 text-[12px] sm:grid-cols-2">
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">الشركة</span>
            <span className="font-medium">{providerName || shipment.delivery_company_name || "—"}</span>
          </p>
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">رقم التتبع</span>
            <span className="num font-medium" dir="ltr">{shipment.tracking_number || "—"}</span>
          </p>
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">حالة الشركة</span>
            <span className="font-medium">{shipment.carrier_status_label || "—"}</span>
          </p>
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">تكلفة الشحن علينا</span>
            <span className="num font-medium">{formatMoney(shipment.shipping_cost)}</span>
          </p>
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">آخر تغيير</span>
            <span className="font-medium">
              {shipment.last_status_change_at
                ? new Date(shipment.last_status_change_at).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })
                : "—"}
            </span>
          </p>
          <p className="flex justify-between gap-2">
            <span className="text-muted-foreground">بيان الشحن</span>
            <span className="num font-medium" dir="ltr">{shipment.manifest_ref || "—"}</span>
          </p>
        </div>

        {shipment.carrier_error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{shipment.carrier_error}</p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {needsConfirm ? (
            <Button
              size="sm"
              className="gap-1.5 bg-brand-600 hover:bg-brand-700"
              disabled={confirm.isPending}
              onClick={() => confirm.mutate()}
            >
              {confirm.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackageCheck className="h-3.5 w-3.5" />}
              تأكيد الطرد لدى الشركة
            </Button>
          ) : null}
          <Button size="sm" variant="outline" className="gap-1.5" disabled={sync.isPending} onClick={() => sync.mutate()}>
            {sync.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            مزامنة الحالة
          </Button>
          {canCancel ? (
            <Button size="sm" variant="ghost" className="gap-1.5 text-red-600" onClick={() => setCancelOpen(true)}>
              <Ban className="h-3.5 w-3.5" /> إلغاء الطرد
            </Button>
          ) : null}
        </div>
        <p className="text-[11px] text-muted-foreground">
          الإلغاء يحذف الطرد فعلياً عند الشركة ويحرّر المخزون المحجوز للطلب.
        </p>
      </CardContent>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>إلغاء الطرد {shipment.order_number}؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُحذف الطرد من حساب شركة التوصيل، ويُلغى الطلب ويُعاد مخزونه إن كان مؤكداً. لا يمكن التراجع.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="سبب الإلغاء (اختياري)"
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>رجوع</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? "جارٍ الإلغاء…" : "تأكيد الإلغاء"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}