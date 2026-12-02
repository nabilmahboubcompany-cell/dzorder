import { Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatMoney } from "@/lib/constants";

export default function ShippingStep({ form, update, wilayas = [] }) {
  const excluded = Array.isArray(form.excluded_wilayas) ? form.excluded_wilayas : [];
  const toggleWilaya = (code) =>
    update("excluded_wilayas", excluded.includes(code) ? excluded.filter((item) => item !== code) : [...excluded, code]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-foreground">يتبع إعدادات المتجر</p>
            <p className="text-[11px] text-muted-foreground">
              التوصيل والمخزون والكمية تُورَّث من إعدادات المتجر. أوقفه لتخصيص هذا المنتج.
            </p>
          </div>
          <Switch
            checked={form.follow_store_settings !== false}
            onCheckedChange={(value) => update("follow_store_settings", value)}
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Truck className="h-4 w-4 text-primary" /> الوزن والأبعاد
        </h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">تُستخدم لحساب تكلفة التوصيل مع شركات الشحن.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">الوزن (غرام)</Label>
            <Input
              type="number"
              min="0"
              value={form.weight_grams}
              onChange={(event) => update("weight_grams", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">سعر توصيل مخصص (دج)</Label>
            <Input
              type="number"
              min="0"
              value={form.custom_delivery_fee}
              disabled={form.follow_store_settings !== false}
              onChange={(event) => update("custom_delivery_fee", event.target.value)}
            />
            <p className="text-[10.5px] text-muted-foreground">
              {form.follow_store_settings !== false
                ? "أوقف «يتبع إعدادات المتجر» لتخصيص سعر التوصيل."
                : `صفر = استخدام سعر المتجر. الحالي: ${formatMoney(form.custom_delivery_fee || 0)}.`}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px]">الطول سم</Label>
            <Input
              type="number"
              min="0"
              value={form.dimensions.length_cm}
              onChange={(event) => update("dimensions", { ...form.dimensions, length_cm: event.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">العرض سم</Label>
            <Input
              type="number"
              min="0"
              value={form.dimensions.width_cm}
              onChange={(event) => update("dimensions", { ...form.dimensions, width_cm: event.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">الارتفاع سم</Label>
            <Input
              type="number"
              min="0"
              value={form.dimensions.height_cm}
              onChange={(event) => update("dimensions", { ...form.dimensions, height_cm: event.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold text-foreground">ولايات مستثناة من التوصيل</h3>
          <span className="num rounded-full bg-paper-2 px-2.5 py-1 text-[11px] text-muted-foreground">
            {excluded.length}
          </span>
        </div>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">علّم الولايات التي لا تصلها هذا المنتج.</p>
        <div className="mt-3 grid max-h-56 grid-cols-2 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-3">
          {wilayas.map((wilaya) => (
            <label key={wilaya.code} className="flex cursor-pointer items-center gap-1.5 text-[11.5px]">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                checked={excluded.includes(wilaya.code)}
                onChange={() => toggleWilaya(wilaya.code)}
              />
              <span className="num text-muted-foreground">{wilaya.code}</span>
              <span className="truncate">{wilaya.name_ar || wilaya.name}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}