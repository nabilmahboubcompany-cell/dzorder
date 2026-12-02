import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { adjustInventory } from "@/lib/inventory-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TYPES = [
  { value: "in", label: "استلام بضاعة (+)" },
  { value: "out", label: "إخراج / خصم (−)" },
  { value: "damaged", label: "كمية تالفة (−)" },
  { value: "return", label: "إرجاع منتج (+)" },
  { value: "adjustment", label: "تسوية إلى رصيد محدد" },
];

const REASON_REQUIRED = ["out", "adjustment", "damaged"];

export default function AdjustStockDialog({ open, onOpenChange, target, preset }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState("in");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(preset?.type || "in");
    setQuantity(String(preset?.quantity ?? 1));
    setUnitCost(preset?.unit_cost ? String(preset.unit_cost) : "");
    setReason(preset?.reason || "");
  }, [open, preset]);

  const mutation = useMutation({
    mutationFn: (payload) => adjustInventory({ data: payload }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(`تم التحديث — الرصيد الآن ${result.stock_after}${result.alerted ? " (تم إرسال تنبيه)" : ""}`);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر تعديل المخزون"),
  });

  const current = target?.variant?.stock_quantity ?? target?.product?.stock_quantity ?? 0;

  const submit = () => {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty < 0) return toast.error("أدخل كمية صحيحة");
    if (REASON_REQUIRED.includes(type) && reason.trim().length < 2) {
      return toast.error("سبب التسوية مطلوب");
    }
    if (["out", "damaged"].includes(type) && qty > Number(current)) {
      return toast.error(`الكمية المتوفرة ${current} فقط`);
    }
    mutation.mutate({
      product_id: target.product.id,
      variant_id: target.variant?.id || null,
      type,
      quantity: Math.round(qty),
      unit_cost: type === "in" && unitCost !== "" ? Number(unitCost) : null,
      reason,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تعديل المخزون</DialogTitle>
          <DialogDescription>كل تعديل يُسجَّل كحركة باسمك مع السبب والرصيد قبل وبعد.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-xl bg-navy-50 p-3 text-sm">
            <p className="font-semibold text-navy-900">{target?.product?.name}</p>
            <p className="mt-0.5 text-xs text-navy-500">
              {target?.variant ? `الخيار: ${target.variant.label} — ` : ""}الرصيد الحالي: {current}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label>نوع الحركة</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{type === "adjustment" ? "الرصيد الجديد" : "الكمية"}</Label>
              <Input type="number" min="0" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </div>
            {type === "in" ? (
              <div className="space-y-1.5">
                <Label>تكلفة الوحدة</Label>
                <Input
                  type="number"
                  min="0"
                  value={unitCost}
                  onChange={(event) => setUnitCost(event.target.value)}
                  placeholder="تُحدّث متوسط التكلفة"
                />
              </div>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label>السبب {REASON_REQUIRED.includes(type) ? <span className="text-destructive">*</span> : null}</Label>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="استلام بضاعة، جرد، تلف…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}