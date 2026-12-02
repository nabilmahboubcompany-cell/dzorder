import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, FileDown, Loader2, Printer, Save } from "lucide-react";
import { getShipmentDetail, updateShipment } from "@/lib/delivery-fns";
import { downloadElementPdf } from "@/lib/slip-pdf";
import CarrierShipmentPanel from "@/components/delivery/CarrierShipmentPanel";
import { DELIVERY_TYPES, SHIPMENT_STATUSES, formatDate, formatMoney } from "@/lib/constants";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import DeliverySlip from "@/components/delivery/DeliverySlip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/delivery/$shipmentId")({
  component: ShipmentDetailPage,
});

const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

function ShipmentDetailPage() {
  const { shipmentId } = Route.useParams();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [layout, setLayout] = useState("a4");
  const [pdfBusy, setPdfBusy] = useState(false);
  const slipRef = useRef(null);

  const { data, isLoading } = useQuery({
    queryKey: ["shipment", shipmentId],
    queryFn: () => getShipmentDetail({ data: { id: shipmentId } }),
  });

  const companies = data?.companies ?? [];

  useEffect(() => {
    if (!data?.shipment) return;
    const shipment = data.shipment;
    setForm({
      delivery_company_id: shipment.delivery_company_id || "none",
      tracking_number: shipment.tracking_number,
      delivery_type: shipment.delivery_type,
      status: shipment.status,
      shipped_date: toDateInput(shipment.shipped_date),
      delivered_date: toDateInput(shipment.delivered_date),
      transferred_amount: shipment.transferred_amount,
      notes: shipment.notes,
    });
  }, [data?.shipment?.id]);

  const mutation = useMutation({
    mutationFn: (payload) => updateShipment({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shipment", shipmentId] });
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
      toast.success("تم حفظ الشحنة");
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }
  if (!data) {
    return <EmptyState title="الشحنة غير موجودة" description="ربما تم حذفها أو لا تنتمي إلى متجرك." />;
  }

  const { shipment, order, items, store } = data;

  const save = () => {
    if (!form) return;
    mutation.mutate({
      id: shipment.id,
      delivery_company_id: form.delivery_company_id === "none" ? "" : form.delivery_company_id,
      tracking_number: form.tracking_number,
      delivery_type: form.delivery_type,
      status: form.status,
      shipped_date: form.shipped_date || "",
      delivered_date: form.delivered_date || "",
      transferred_amount: Number(form.transferred_amount) || 0,
      notes: form.notes,
    });
  };

  return (
    <div>
      <div className="no-print">
        <Link to="/delivery" className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-500 hover:text-navy-800">
          <ArrowRight className="h-4 w-4" /> رجوع للتوصيل
        </Link>

        <PageHeader
          title={`شحنة ${shipment.order_number}`}
          description={`${shipment.customer_name || order?.customer_name || ""} — ${formatMoney(shipment.cod_amount)}`}
          action={
            <>
              <div className="flex items-center gap-1 rounded-lg bg-navy-50 p-1">
                {[
                  { value: "a4", label: "A4" },
                  { value: "thermal", label: "حراري" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLayout(option.value)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium",
                      layout === option.value ? "bg-white text-navy-900 shadow-sm" : "text-navy-500",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                className="gap-2"
                disabled={pdfBusy}
                onClick={async () => {
                  try {
                    setPdfBusy(true);
                    await downloadElementPdf(slipRef.current, `bordereau-${shipment.order_number}.pdf`);
                  } catch (error) {
                    toast.error(error?.message || "تعذر إنشاء PDF");
                  } finally {
                    setPdfBusy(false);
                  }
                }}
              >
                {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} تحميل PDF
              </Button>
              <Button onClick={() => window.print()} className="gap-2 bg-brand-600 hover:bg-brand-700">
                <Printer className="h-4 w-4" /> طباعة
              </Button>
            </>
          }
        />

        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <Card className="border-navy-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">بيانات الشحنة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {form ? (
                <>
                  <div className="space-y-1.5">
                    <Label>شركة التوصيل</Label>
                    <Select value={form.delivery_company_id} onValueChange={(value) => setForm({ ...form, delivery_company_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="اختر الشركة" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون شركة</SelectItem>
                        {companies.map((company) => (
                          <SelectItem key={company.id} value={company.id}>
                            {company.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>رقم التتبع</Label>
                      <Input dir="ltr" value={form.tracking_number} onChange={(event) => setForm({ ...form, tracking_number: event.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>نوع التوصيل</Label>
                      <Select value={form.delivery_type} onValueChange={(value) => setForm({ ...form, delivery_type: value })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DELIVERY_TYPES.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>تاريخ الإرسال</Label>
                      <Input type="date" value={form.shipped_date} onChange={(event) => setForm({ ...form, shipped_date: event.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>تاريخ التسليم</Label>
                      <Input type="date" value={form.delivered_date} onChange={(event) => setForm({ ...form, delivered_date: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>الحالة</Label>
                    <Select value={form.status} onValueChange={(value) => setForm({ ...form, status: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SHIPMENT_STATUSES.map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>المبلغ المحوّل إلينا (دج)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.transferred_amount}
                      onChange={(event) => setForm({ ...form, transferred_amount: event.target.value })}
                    />
                    <p className="text-[11px] text-navy-400">
                      مبلغ التحصيل {formatMoney(shipment.cod_amount)} — المستحق {formatMoney(shipment.outstanding)}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
                  </div>
                  <Button className="w-full gap-2 bg-brand-600 hover:bg-brand-700" onClick={save} disabled={mutation.isPending}>
                    {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ الشحنة
                  </Button>
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-navy-100 bg-navy-50/40 p-2">
            <CardContent className="overflow-x-auto p-2">
              <div ref={slipRef}>
                <DeliverySlip store={store} order={order} shipment={shipment} items={items} layout={layout} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-4">
          <CarrierShipmentPanel shipment={shipment} />
        </div>
      </div>

      <p className="no-print mt-4 text-[11px] text-navy-400">
        وصل التسليم قابل للطباعة بحجم A4 أو على طابعة حرارية 80مم. آخر تحديث: {formatDate(shipment.created_date)}
      </p>
    </div>
  );
}