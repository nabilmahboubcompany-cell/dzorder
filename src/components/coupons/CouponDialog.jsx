import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { couponTargets, saveCoupon } from "@/lib/coupons-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const empty = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  min_subtotal: "",
  max_uses: "",
  max_uses_per_customer: "",
  first_order_only: false,
  starts_at: "",
  expires_at: "",
  product_ids: [],
  category_ids: [],
  is_active: true,
};

const toggle = (list, id) => (list.includes(id) ? list.filter((row) => row !== id) : [...list, id]);

export default function CouponDialog({ open, onOpenChange, coupon, onSaved }) {
  const [form, setForm] = useState(empty);
  const save = useServerFn(saveCoupon);
  const targetsFn = useServerFn(couponTargets);

  const { data: targets } = useQuery({
    queryKey: ["coupon-targets"],
    queryFn: () => targetsFn(),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      coupon
        ? {
            code: coupon.code,
            description: coupon.description,
            type: coupon.type,
            value: String(coupon.value),
            min_subtotal: coupon.min_subtotal ? String(coupon.min_subtotal) : "",
            max_uses: coupon.max_uses ? String(coupon.max_uses) : "",
            max_uses_per_customer: coupon.max_uses_per_customer ? String(coupon.max_uses_per_customer) : "",
            first_order_only: coupon.first_order_only === true,
            starts_at: coupon.starts_at || "",
            expires_at: coupon.expires_at || "",
            product_ids: coupon.product_ids || [],
            category_ids: coupon.category_ids || [],
            is_active: coupon.is_active,
          }
        : empty,
    );
  }, [open, coupon]);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: coupon?.id || null,
          code: form.code,
          description: form.description,
          type: form.type,
          value: Number(form.value) || 0,
          min_subtotal: Number(form.min_subtotal) || 0,
          max_uses: Number(form.max_uses) || 0,
          max_uses_per_customer: Number(form.max_uses_per_customer) || 0,
          first_order_only: form.first_order_only,
          starts_at: form.starts_at || "",
          expires_at: form.expires_at || "",
          product_ids: form.product_ids,
          category_ids: form.category_ids,
          is_active: form.is_active,
        },
      }),
    onSuccess: () => {
      toast.success(coupon ? "تم تحديث الكود" : "تم إنشاء الكود");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ الكود"),
  });

  const scoped = form.product_ids.length > 0 || form.category_ids.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{coupon ? "تعديل كود الخصم" : "كود خصم جديد"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>الكود</Label>
              <Input
                dir="ltr"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                placeholder="RAMADAN20"
                maxLength={24}
              />
            </div>
            <div className="space-y-1.5">
              <Label>وصف داخلي</Label>
              <Input
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="حملة رمضان"
                maxLength={160}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>نوع الخصم</Label>
              <Select value={form.type} onValueChange={(value) => setForm({ ...form, type: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">نسبة %</SelectItem>
                  <SelectItem value="fixed">مبلغ ثابت دج</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{form.type === "percent" ? "النسبة %" : "المبلغ دج"}</Label>
              <Input
                type="number"
                min="1"
                value={form.value}
                onChange={(event) => setForm({ ...form, value: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>أدنى مجموع للسلة</Label>
              <Input
                type="number"
                min="0"
                value={form.min_subtotal}
                onChange={(event) => setForm({ ...form, min_subtotal: event.target.value })}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>حد الاستعمال الكلي</Label>
              <Input
                type="number"
                min="0"
                value={form.max_uses}
                onChange={(event) => setForm({ ...form, max_uses: event.target.value })}
                placeholder="غير محدود"
              />
            </div>
            <div className="space-y-1.5">
              <Label>حد لكل زبون</Label>
              <Input
                type="number"
                min="0"
                value={form.max_uses_per_customer}
                onChange={(event) => setForm({ ...form, max_uses_per_customer: event.target.value })}
                placeholder="غير محدود"
              />
            </div>
            <div className="space-y-1.5">
              <Label>يبدأ في</Label>
              <Input
                type="date"
                value={form.starts_at}
                onChange={(event) => setForm({ ...form, starts_at: event.target.value })}
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>ينتهي في</Label>
              <Input
                type="date"
                value={form.expires_at}
                onChange={(event) => setForm({ ...form, expires_at: event.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
            <div>
              <p className="text-sm text-navy-700">أول طلب فقط</p>
              <p className="text-[11px] text-navy-500">يُرفض الكود لمن سبق له الطلب من المتجر</p>
            </div>
            <Switch
              checked={form.first_order_only}
              onCheckedChange={(value) => setForm({ ...form, first_order_only: value })}
            />
          </div>

          <div className="rounded-lg border border-navy-100 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-navy-800">تقييد بمنتجات أو تصنيفات</p>
              {scoped ? (
                <button
                  type="button"
                  className="text-[11.5px] text-navy-500 underline"
                  onClick={() => setForm({ ...form, product_ids: [], category_ids: [] })}
                >
                  إلغاء التقييد
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-[11px] text-navy-500">
              بدون تحديد: الكود يعمل على كامل السلة. مع تحديد: يُحسب الخصم على المنتجات المؤهلة فقط.
            </p>

            {targets?.categories?.length ? (
              <div className="mt-2.5">
                <p className="mb-1.5 text-[11.5px] font-medium text-navy-700">التصنيفات</p>
                <div className="flex flex-wrap gap-1.5">
                  {targets.categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setForm({ ...form, category_ids: toggle(form.category_ids, category.id) })}
                      className={`rounded-full border px-2.5 py-1 text-[11.5px] transition ${
                        form.category_ids.includes(category.id)
                          ? "border-brand-500 bg-brand-50 text-brand-700"
                          : "border-navy-100 text-navy-600 hover:border-navy-300"
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {targets?.products?.length ? (
              <div className="mt-2.5">
                <p className="mb-1.5 text-[11.5px] font-medium text-navy-700">المنتجات</p>
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-navy-100 p-1.5">
                  {targets.products.map((product) => (
                    <label
                      key={product.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-[12px] text-navy-700 hover:bg-navy-50"
                    >
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#1FA463]"
                        checked={form.product_ids.includes(product.id)}
                        onChange={() => setForm({ ...form, product_ids: toggle(form.product_ids, product.id) })}
                      />
                      <span className="truncate">{product.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
            <p className="text-sm text-navy-700">الكود مفعّل</p>
            <Switch checked={form.is_active} onCheckedChange={(value) => setForm({ ...form, is_active: value })} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            className="gap-2 bg-brand-600 hover:bg-brand-700"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || form.code.trim().length < 2 || !Number(form.value)}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}