import { Sparkles } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const EMPTY = { enabled: false, product_id: "", title: "", note: "", cta_text: "", price: 0 };

// العرض الإضافي بعد الطلب (Upsell): يُعرض بعد إرسال الطلب، بسعر خاص، ويُضاف لنفس الطلب.
export default function LandingUpsellSettings({ upsell, products = [], onChange }) {
  const value = upsell || EMPTY;
  const set = (key, next) => onChange({ ...value, [key]: next });
  const selected = products.find((product) => product.id === value.product_id);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
            <Sparkles className="h-4 w-4" /> عرض إضافي بعد الطلب
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">
            يظهر بعد إرسال الطلب، ويضيفه الزبون بضغطة واحدة إلى نفس الطلب.
          </p>
        </div>
        <Switch checked={!!value.enabled} onCheckedChange={(next) => set("enabled", next)} />
      </div>

      {value.enabled ? (
        <div className="mt-3 space-y-2.5 rounded-xl border border-navy-100 bg-navy-50/40 p-3">
          <div>
            <Label className="text-[11px] text-navy-600">المنتج المقترح</Label>
            {products.length ? (
              <Select value={value.product_id || ""} onValueChange={(next) => set("product_id", next)}>
                <SelectTrigger className="mt-1 h-9 text-[12px]">
                  <SelectValue placeholder="اختر منتجاً" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} — {formatMoney(product.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="mt-1 text-[11px] leading-relaxed text-navy-500">
                أضف منتجاً ثانياً بلا مقاسات وألوان لتتمكن من اختياره هنا.
              </p>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-[11px] text-navy-600">السعر الخاص (دج)</Label>
              <Input
                type="number"
                min={0}
                step={50}
                value={value.price || ""}
                placeholder={selected ? String(selected.price) : "0"}
                onChange={(event) => set("price", Number(event.target.value) || 0)}
                className="mt-1 h-9 text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[11px] text-navy-600">نص الزر</Label>
              <Input
                value={value.cta_text || ""}
                placeholder="أضفه إلى طلبي"
                maxLength={40}
                onChange={(event) => set("cta_text", event.target.value)}
                className="mt-1 h-9 text-[12px]"
              />
            </div>
          </div>

          <div>
            <Label className="text-[11px] text-navy-600">عنوان العرض</Label>
            <Input
              value={value.title || ""}
              placeholder="مثال: خذ حزاماً ثانياً بنصف السعر"
              maxLength={90}
              onChange={(event) => set("title", event.target.value)}
              className="mt-1 h-9 text-[12px]"
            />
          </div>

          <div>
            <Label className="text-[11px] text-navy-600">سطر توضيحي</Label>
            <Input
              value={value.note || ""}
              placeholder="مثال: عرض متاح مرة واحدة مع هذا الطلب فقط"
              maxLength={160}
              onChange={(event) => set("note", event.target.value)}
              className="mt-1 h-9 text-[12px]"
            />
          </div>

          <p className="text-[10.5px] leading-relaxed text-navy-400">
            السعر هنا هو ما يدفعه الزبون عند إضافة العرض — تحقق منه قبل النشر.
          </p>
        </div>
      ) : null}
    </div>
  );
}