import { useState } from "react";
import { Ban, Loader2, Printer } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const METHOD_LABEL = { cash: "نقدًا", card: "بطاقة", credit: "آجل" };

export default function PosReceipt({
  store,
  sale,
  lines = [],
  canVoid = true,
  onVoid,
  onNewSale,
  voiding = false,
}) {
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);

  if (!sale) return null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-foreground">إيصال {sale.receipt_no}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            تصدير
          </Button>
          {sale.status === "voided" ? (
            <span className="chip-danger rounded-md px-2.5 py-1 text-[11.5px] font-medium">ملغى</span>
          ) : (
            <Button type="button" variant="outline" size="sm" disabled={!canVoid} onClick={() => setOpen(true)}>
              <Ban className="h-3.5 w-3.5" />
              إلغاء البيع
            </Button>
          )}
          <Button type="button" size="sm" onClick={onNewSale}>
            بيع جديد
          </Button>
        </div>
      </div>

      <div className="print-area slip-thermal mx-auto w-[80mm] max-w-full rounded-md border border-border bg-white p-4 text-black">
        <div className="text-center">
          <p className="font-display text-[14px] font-bold">{store?.name || "المتجر"}</p>
          <p className="mt-0.5 text-[11px]">إيصال نقطة بيع · {sale.receipt_no}</p>
          <p className="text-[11px]">{formatDate(sale.sold_at)}</p>
        </div>

        <table className="mt-3 w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-y border-black/20">
              <th className="py-1 text-start font-semibold">المنتج</th>
              <th className="py-1 text-center font-semibold">الكمية</th>
              <th className="py-1 text-end font-semibold">الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id || `${line.product_id}-${line.variant_id || "base"}`} className="border-b border-dashed border-black/15">
                <td className="py-1 pe-1">
                  {line.product_name}
                  {line.variant_label ? <span className="block text-[10px]">{line.variant_label}</span> : null}
                </td>
                <td className="num py-1 text-center">{line.qty}</td>
                <td className="num py-1 text-end">{formatMoney(line.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span>المجموع الفرعي</span>
            <span className="num">{formatMoney(sale.subtotal)}</span>
          </div>
          {sale.discount > 0 ? (
            <div className="flex justify-between">
              <span>خصم</span>
              <span className="num">-{formatMoney(sale.discount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-black/20 pt-1 text-[12px] font-bold">
            <span>الإجمالي</span>
            <span className="num">{formatMoney(sale.total)}</span>
          </div>
          <div className="flex justify-between">
            <span>طريقة الدفع</span>
            <span>{METHOD_LABEL[sale.method] || sale.method}</span>
          </div>
          <div className="flex justify-between">
            <span>المدفوع</span>
            <span className="num">{formatMoney(sale.paid)}</span>
          </div>
          <div className="flex justify-between">
            <span>الباقي</span>
            <span className="num">{formatMoney(sale.change)}</span>
          </div>
        </div>

        {sale.customer_phone ? <p className="mt-2 text-[10.5px]">هاتف العميل: {sale.customer_phone}</p> : null}
        {sale.notes ? <p className="mt-1 text-[10.5px]">ملاحظات: {sale.notes}</p> : null}
        <p className="mt-3 text-center text-[10.5px]">شكراً لتعاملكم معنا</p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>إلغاء البيع {sale.receipt_no}</DialogTitle>
          </DialogHeader>
          <label className="block">
            <span className="mb-1 block text-[12px] text-muted-foreground">سبب الإلغاء</span>
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              placeholder="مثال: خطأ في المنتج"
              className="text-[12.5px]"
            />
          </label>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={voiding || reason.trim().length < 3}
              onClick={async () => {
                await onVoid?.(reason.trim());
                setOpen(false);
                setReason("");
              }}
            >
              {voiding ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              إلغاء البيع
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}