import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { savePurchaseOrder } from "@/lib/suppliers-fns";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const blankLine = () => ({ product_id: "", quantity: "1", unit_cost: "" });

export default function PurchaseOrderDialog({ open, onOpenChange, order, products, suppliers, onSaved }) {
  const [form, setForm] = useState({ supplier_id: "", expected_date: "", shipping_cost: "", notes: "" });
  const [lines, setLines] = useState([blankLine()]);
  const save = useServerFn(savePurchaseOrder);

  useEffect(() => {
    if (!open) return;
    setForm(
      order
        ? {
            supplier_id: order.supplier_id,
            expected_date: order.expected_date || "",
            shipping_cost: order.shipping_cost ? String(order.shipping_cost) : "",
            notes: order.notes || "",
          }
        : { supplier_id: "", expected_date: "", shipping_cost: "", notes: "" },
    );
    setLines(
      order?.items?.length
        ? order.items.map((item) => ({
            product_id: item.product_id,
            quantity: String(item.quantity),
            unit_cost: String(item.unit_cost),
          }))
        : [blankLine()],
    );
  }, [open, order]);

  const activeSuppliers = suppliers.filter((supplier) => supplier.is_active);
  const subtotal = lines.reduce(
    (sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0),
    0,
  );
  const total = subtotal + (Number(form.shipping_cost) || 0);

  const setLine = (index, patch) =>
    setLines((current) => current.map((line, position) => (position === index ? { ...line, ...patch } : line)));

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: order?.id || null,
          supplier_id: form.supplier_id,
          expected_date: form.expected_date,
          shipping_cost: Number(form.shipping_cost) || 0,
          notes: form.notes,
          items: lines
            .filter((line) => line.product_id && Number(line.quantity) > 0)
            .map((line) => ({
              product_id: line.product_id,
              quantity: Number(line.quantity) || 0,
              unit_cost: Number(line.unit_cost) || 0,
            })),
        },
      }),
    onSuccess: () => {
      toast.success(order ? "تم تحديث أمر الشراء" : "تم إنشاء أمر الشراء");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ أمر الشراء"),
  });

  const valid =
    !!form.supplier_id && lines.some((line) => line.product_id && Number(line.quantity) > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{order ? `تعديل ${order.po_number}` : "أمر شراء جديد"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label>المورد</Label>
              <Select value={form.supplier_id} onValueChange={(value) => setForm({ ...form, supplier_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر المورد" />
                </SelectTrigger>
                <SelectContent>
                  {activeSuppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>تاريخ الوصول المتوقع</Label>
              <Input
                type="date"
                value={form.expected_date}
                onChange={(event) => setForm({ ...form, expected_date: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>تكلفة الشحن</Label>
              <Input
                type="number"
                min="0"
                value={form.shipping_cost}
                onChange={(event) => setForm({ ...form, shipping_cost: event.target.value })}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>البنود</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() => setLines((current) => [...current, blankLine()])}
              >
                <Plus className="h-3.5 w-3.5" /> بند
              </Button>
            </div>

            <div className="space-y-2">
              {lines.map((line, index) => (
                <div key={index} className="grid grid-cols-[1fr_72px_96px_32px] items-center gap-2">
                  <Select
                    value={line.product_id}
                    onValueChange={(value) => {
                      const product = products.find((item) => item.id === value);
                      setLine(index, {
                        product_id: value,
                        unit_cost: line.unit_cost || (product?.cost_price ? String(product.cost_price) : ""),
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر منتجاً" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={(event) => setLine(index, { quantity: event.target.value })}
                    aria-label="الكمية"
                  />
                  <Input
                    type="number"
                    min="0"
                    value={line.unit_cost}
                    onChange={(event) => setLine(index, { unit_cost: event.target.value })}
                    placeholder="تكلفة الوحدة"
                    aria-label="تكلفة الوحدة"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setLines((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current))}
                    aria-label="حذف البند"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </div>

          <div className="rounded-md border border-border bg-paper-2 px-3 py-2.5 text-[12.5px]">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>المجموع الفرعي</span>
              <span className="num">{formatMoney(subtotal)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-muted-foreground">
              <span>الشحن</span>
              <span className="num">{formatMoney(Number(form.shipping_cost) || 0)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
              <span>الإجمالي</span>
              <span className="num">{formatMoney(total)}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !valid}>
            {mutation.isPending ? "جارٍ الحفظ…" : "حفظ الأمر"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}