import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveUpsellOffer } from "@/lib/funnel-fns";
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
  trigger: "order_placed",
  product_id: "",
  downsell_product_id: "",
  title: "",
  description: "",
  price_override: "",
  discount_percent: "",
  is_active: true,
};

// عرض بعد الطلب: إضافة بنقرة واحدة، وبديل أخف إن رفض الزبون.
export default function UpsellOfferDialog({ open, onOpenChange, products, offer, onSaved }) {
  const save = useServerFn(saveUpsellOffer);
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (!open) return;
    setForm(
      offer
        ? {
            trigger: offer.trigger || "order_placed",
            product_id: offer.product_id || "",
            downsell_product_id: offer.downsell_product_id || "",
            title: offer.title || "",
            description: offer.description || "",
            price_override: offer.price_override || "",
            discount_percent: offer.discount_percent || "",
            is_active: offer.is_active !== false,
          }
        : empty,
    );
  }, [open, offer]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: offer?.id || null,
          trigger: form.trigger,
          product_id: form.product_id,
          downsell_product_id: form.downsell_product_id || "",
          title: form.title,
          description: form.description,
          price_override: Number(form.price_override) || 0,
          discount_percent: Number(form.discount_percent) || 0,
          is_active: form.is_active,
        },
      }),
    onSuccess: () => {
      toast.success("تم حفظ العرض");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{offer ? "تعديل العرض" : "عرض بعد الطلب"}</DialogTitle>
          <DialogDescription>يظهر بعد إرسال الطلب، ويُضاف بنقرة واحدة دون إعادة البيانات.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>وقت العرض</Label>
              <Select value={form.trigger} onValueChange={(value) => set("trigger", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="order_placed">بعد إرسال الطلب</SelectItem>
                  <SelectItem value="order_confirmed">بعد تأكيد الطلب</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
          </div>

          <div className="space-y-1.5">
            <Label>العنوان</Label>
            <Input
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="عرض خاص لطلبك فقط"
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
                placeholder="سعر المنتج"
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

          <div className="space-y-1.5">
            <Label>البديل الأخف (Downsell)</Label>
            <Select
              value={form.downsell_product_id || "none"}
              onValueChange={(value) => set("downsell_product_id", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="بدون بديل" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="none">بدون بديل</SelectItem>
                {products
                  .filter((product) => product.id !== form.product_id)
                  .map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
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
          <Button disabled={!form.product_id || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}