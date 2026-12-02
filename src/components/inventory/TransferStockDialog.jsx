import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { transferStock } from "@/lib/inventory-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// خيارات مسطّحة: منتج بلا خيارات + كل متغير كسطر مستقل.
export function stockOptions(products = []) {
  const rows = [];
  products.forEach((product) => {
    if (product.track_inventory === false) return;
    if (product.variants.length) {
      product.variants.forEach((variant) => {
        rows.push({
          key: `v:${variant.id}`,
          product_id: product.id,
          variant_id: variant.id,
          label: `${product.name} — ${variant.label}`,
          stock: variant.stock_quantity,
        });
      });
    } else {
      rows.push({
        key: `p:${product.id}`,
        product_id: product.id,
        variant_id: "",
        label: product.name,
        stock: product.stock_quantity,
      });
    }
  });
  return rows;
}

export default function TransferStockDialog({ open, onOpenChange, products }) {
  const queryClient = useQueryClient();
  const options = useMemo(() => stockOptions(products), [products]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) return;
    setFrom("");
    setTo("");
    setQuantity("1");
    setReason("");
  }, [open]);

  const mutation = useMutation({
    mutationFn: (payload) => transferStock({ data: payload }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(`تم التحويل ${result.transfer_ref}`);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر التحويل"),
  });

  const source = options.find((option) => option.key === from);

  const submit = () => {
    const sourceRow = options.find((option) => option.key === from);
    const targetRow = options.find((option) => option.key === to);
    const qty = Math.round(Number(quantity));
    if (!sourceRow || !targetRow) return toast.error("اختر الصنف المصدر والهدف");
    if (sourceRow.key === targetRow.key) return toast.error("اختر صنفين مختلفين");
    if (!Number.isFinite(qty) || qty < 1) return toast.error("أدخل كمية صحيحة");
    if (qty > sourceRow.stock) return toast.error(`المتوفر في المصدر ${sourceRow.stock} فقط`);
    mutation.mutate({
      from_product_id: sourceRow.product_id,
      from_variant_id: sourceRow.variant_id || null,
      to_product_id: targetRow.product_id,
      to_variant_id: targetRow.variant_id || null,
      quantity: qty,
      reason,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تحويل مخزون بين الأصناف</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>من الصنف</Label>
            <Select value={from} onValueChange={setFrom}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الصنف المصدر" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {options.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.label} — {option.stock}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-center text-muted-foreground">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <div className="space-y-1.5">
            <Label>إلى الصنف</Label>
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الصنف الهدف" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {options.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.label} — {option.stock}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>الكمية</Label>
              <Input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
              {source ? <p className="text-[11px] text-muted-foreground">المتوفر: {source.stock}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label>السبب</Label>
              <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="نقل بين مخازن" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تحويل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}