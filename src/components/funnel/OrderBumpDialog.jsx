import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveOrderBump } from "@/lib/funnel-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const empty = {
  product_id: "",
  title: "",
  description: "",
  price_override: "",
  discount_percent: "",
  applies_to: "all",
  target_id: "",
  is_active: true,
};

// عرض إضافي داخل فورم الطلب: منتج ثانٍ يزيد المجموع ويُسجّل كبند منفصل.
export default function OrderBumpDialog({ open, onOpenChange, products, landings, bump, onSaved }) {
  const save = useServerFn(saveOrderBump);
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (!open) return;
    setForm(
      bump
        ? {
            product_id: bump.product_id || "",
            title: bump.title || "",
            description: bump.description || "",
            price_override: bump.price_override || "",
            discount_percent: bump.discount_percent || "",
            applies_to: bump.applies_to || "all",
            target_id: bump.target_id || "",
            is_active: bump.is_active !== false,
          }
        : empty,
    );
  }, [open, bump]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: bump?.id || null,
          product_id: form.product_id,
          title: form.title,
          description: form.description,
          price_override: Number(form.price_override) || 0,
          discount_percent: Number(form.discount_percent) || 0,
          applies_to: form.applies_to,
          target_id: form.applies_to === "all" ? "" : form.target_id,
          is_active: form.is_active,
        },
      }),
    onSuccess: () => {
      toast.success("تم حفظ العرض الإضافي");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const targets = form.applies_to === "landing" ? landings : products;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{bump ? "تعديل العرض الإضافي" : "عرض إضافي جديد"}</DialogTitle>
          <DialogDescription>يظهر كخيار اختياري داخل فورم الدفع عند الاستلام.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>المنتج المعروض</Label>
            <Select value={form.product_id} onValueChange={(value) => set("product_id", value)}>
              <SelectTrigger>
                <SelectValue placeholder="اختر منتجاً" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>العنوان</Label>
            <Input
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="أضف جوارب قطنية بنصف السعر"
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label>الوصف</Label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
              maxLength={300}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>سعر خاص (دج)</Label>
              <Input
                type="number"
                min={0}
                value={form.price_override}
                onChange={(event) => set("price_override", event.target.value)}
                placeholder="اتركه فارغاً لسعر المنتج"
              />
            </div>
            <div className="space-y-1.5">
              <Label>خصم %</Label>
              <Input
                type="number"
                min={0}
                max={90}
                value={form.discount_percent}
                onChange={(event) => set("discount_percent", event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>يظهر في</Label>
              <Select value={form.applies_to} onValueChange={(value) => set("applies_to", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الصفحات</SelectItem>
                  <SelectItem value="product">منتج محدد</SelectItem>
                  <SelectItem value="landing">صفحة هبوط محددة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {form.applies_to !== "all" ? (
              <div className="space-y-1.5">
                <Label>{form.applies_to === "landing" ? "صفحة الهبوط" : "المنتج"}</Label>
                <Select value={form.target_id} onValueChange={(value) => set("target_id", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {targets.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name || item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <span className="text-[12.5px] font-medium text-foreground">مُفعّل</span>
            <Switch checked={form.is_active} onCheckedChange={(value) => set("is_active", value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            disabled={!form.product_id || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}