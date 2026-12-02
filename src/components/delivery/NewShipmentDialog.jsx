import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, PackagePlus } from "lucide-react";
import { createShipmentDraft, getShippingQueue } from "@/lib/shipment-fns";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function NewShipmentDialog({ open, onOpenChange, onCreated }) {
  const queryClient = useQueryClient();
  const [orderId, setOrderId] = useState("");
  const [carrierId, setCarrierId] = useState("");
  const [deliveryType, setDeliveryType] = useState("home");
  const [shippingCost, setShippingCost] = useState("");
  const [notes, setNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["shipping-queue"],
    enabled: open,
    queryFn: () => getShippingQueue(),
  });

  const orders = data?.orders ?? [];
  const carriers = data?.carriers ?? [];

  const create = useMutation({
    mutationFn: (payload) => createShipmentDraft({ data: payload }),
    onSuccess: (shipment) => {
      toast.success(`أُنشئت مسودة الطرد ${shipment.order_number} — راجعها ثم أكّدها لإرسالها للشركة`);
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
      queryClient.invalidateQueries({ queryKey: ["shipping-queue"] });
      setOrderId("");
      setNotes("");
      setShippingCost("");
      onOpenChange(false);
      onCreated?.(shipment);
    },
    onError: (error) => toast.error(error?.message || "تعذر إنشاء المسودة"),
  });

  const submit = () => {
    if (!orderId || !carrierId) {
      toast.error("اختر الطلب وشركة التوصيل");
      return;
    }
    create.mutate({
      order_id: orderId,
      carrier_integration_id: carrierId,
      delivery_type: deliveryType,
      shipping_cost: Number(shippingCost) || 0,
      notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>طرد جديد — مسودة أولاً</DialogTitle>
          <DialogDescription>
            تُنشأ مسودة محلية فقط. لا يصل أي شيء إلى شركة التوصيل قبل الضغط على «تأكيد الطرد».
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="grid place-items-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          </div>
        ) : carriers.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
            لا توجد شركة توصيل مفعّلة. اربط حسابك من صفحة التكاملات أولاً.
          </p>
        ) : orders.length === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-2 text-[12px] text-muted-foreground">
            لا توجد طلبات مؤكدة بلا طرد. أكّد الطلب أولاً من صفحة الطلبات.
          </p>
        ) : (
          <div className="space-y-3">
            <div>
              <Label className="mb-1 block text-[12px]">الطلب</Label>
              <Select value={orderId} onValueChange={setOrderId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر طلباً مؤكداً" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {orders.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.order_number} — {order.customer_name} — {formatMoney(order.total)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-1 block text-[12px]">شركة التوصيل</Label>
              <Select value={carrierId} onValueChange={setCarrierId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر شركة مرتبطة" />
                </SelectTrigger>
                <SelectContent>
                  {carriers.map((carrier) => (
                    <SelectItem key={carrier.id} value={carrier.id}>
                      {carrier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1 block text-[12px]">نوع التوصيل</Label>
                <Select value={deliveryType} onValueChange={setDeliveryType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home">توصيل للمنزل</SelectItem>
                    <SelectItem value="office">مكتب (Stopdesk)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1 block text-[12px]">تكلفة الشحن علينا (دج)</Label>
                <Input
                  type="number"
                  min="0"
                  value={shippingCost}
                  onChange={(event) => setShippingCost(event.target.value)}
                  placeholder="0"
                />
              </div>
            </div>

            <div>
              <Label className="mb-1 block text-[12px]">ملاحظة للشركة</Label>
              <Textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>

            <p className="text-[11px] text-muted-foreground">
              تُحتسب تكلفة الشحن كمصروف على الطلب، فتظهر داخل ربحه في التقارير المالية.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button className="bg-brand-600 hover:bg-brand-700" disabled={create.isPending || carriers.length === 0} onClick={submit}>
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackagePlus className="h-4 w-4" />} حفظ المسودة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}