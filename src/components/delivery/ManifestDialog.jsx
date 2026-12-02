import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, Printer } from "lucide-react";
import { getShipmentManifest } from "@/lib/shipment-fns";
import { deliveryTypeLabel, downloadCsv, formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const HEADERS = ["#", "الطلب", "الزبون", "الهاتف", "الولاية", "البلدية", "الشركة", "التتبع", "النوع", "التحصيل"];

export default function ManifestDialog({ open, onOpenChange, ids }) {
  const printRef = useRef(null);
  const { data, isLoading } = useQuery({
    queryKey: ["manifest", ids],
    enabled: open && ids.length > 0,
    queryFn: () => getShipmentManifest({ data: { ids } }),
  });

  const lines = data?.lines ?? [];

  const exportCsv = () =>
    downloadCsv(
      `manifest-${data?.manifest_ref || "shipping"}.csv`,
      lines.map((line) => [
        line.index,
        line.order_number,
        line.customer_name,
        line.phone,
        line.wilaya_name,
        line.municipality,
        line.carrier,
        line.tracking_number,
        deliveryTypeLabel(line.delivery_type),
        line.cod_amount,
      ]),
      HEADERS,
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>بيان شحن جماعي {data?.manifest_ref ? `— ${data.manifest_ref}` : ""}</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="grid place-items-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          </div>
        ) : (
          <div ref={printRef} className="print-area rounded-lg border border-border p-4">
            <div className="mb-3 flex items-start justify-between gap-4 border-b border-border pb-3">
              <div>
                <p className="font-display text-base font-bold">{data?.store?.name || "المتجر"}</p>
                <p className="num text-[11px] text-muted-foreground" dir="ltr">{data?.store?.phone || ""}</p>
                <p className="text-[11px] text-muted-foreground">{data?.store?.address || ""}</p>
              </div>
              <div className="text-left">
                <p className="text-[11px] font-semibold text-muted-foreground">بيان شحن</p>
                <p className="num text-sm font-bold">{data?.manifest_ref}</p>
                <p className="text-[11px] text-muted-foreground">{data?.created_at ? new Date(data.created_at).toLocaleString("ar-DZ") : ""}</p>
              </div>
            </div>

            <table className="w-full text-[11.5px]">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  {HEADERS.map((header) => (
                    <th key={header} className="px-1.5 py-1.5 text-right font-semibold">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id} className="border-b border-dashed border-border">
                    <td className="num px-1.5 py-1.5">{line.index}</td>
                    <td className="num px-1.5 py-1.5 font-medium">{line.order_number}</td>
                    <td className="px-1.5 py-1.5">{line.customer_name}</td>
                    <td className="num px-1.5 py-1.5" dir="ltr">{line.phone}</td>
                    <td className="px-1.5 py-1.5">{line.wilaya_name}</td>
                    <td className="px-1.5 py-1.5">{line.municipality}</td>
                    <td className="px-1.5 py-1.5">{line.carrier}</td>
                    <td className="num px-1.5 py-1.5" dir="ltr">{line.tracking_number || "—"}</td>
                    <td className="px-1.5 py-1.5">{deliveryTypeLabel(line.delivery_type)}</td>
                    <td className="num px-1.5 py-1.5">{formatMoney(line.cod_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-2 text-[12px]">
              <span>عدد الطرود: <b className="num">{data?.totals?.parcels ?? 0}</b></span>
              <span>للمكتب: <b className="num">{data?.totals?.office ?? 0}</b></span>
              <span>إجمالي التحصيل: <b className="num">{formatMoney(data?.totals?.cod ?? 0)}</b></span>
              <span className="text-[10px] text-muted-foreground">توقيع الشركة: ....................</span>
            </div>
          </div>
        )}

        <DialogFooter className="no-print">
          <Button variant="outline" className="gap-1.5" onClick={exportCsv} disabled={lines.length === 0}>
            <Download className="h-4 w-4" /> تصدير CSV
          </Button>
          <Button className="gap-1.5 bg-brand-600 hover:bg-brand-700" onClick={() => window.print()} disabled={lines.length === 0}>
            <Printer className="h-4 w-4" /> طباعة البيان
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}