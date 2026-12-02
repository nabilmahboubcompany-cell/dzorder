import { Gift } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

const EMPTY = { enabled: false, product_id: "", title: "", price: 0 };

// العرض الإضافي داخل فورم الطلب (Order Bump): منتج ثانٍ بسعر خاص يضيفه الزبون بضغطة.
export default function LandingBumpSettings({ bump, products = [], onChange }) {
  const value = bump || EMPTY;
  const set = (key, next) => onChange({ ...value, [key]: next });
  const selected = products.find((product) => product.id === value.product_id);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-900">
            <Gift className="h-4 w-4" /> عرض إضافي داخل الفورم
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">
            منتج ثانٍ يقترحه الزبون بضغطة واحدة قبل تأكيد الطلب — يرفع متوسط قيمة الطلب.
          </p>
        </div>
        <Switch checked={!!value.enabled} onCheckedChange={(next) => set("enabled", next)} />
      </div>

      {value.enabled ? (
        <div className="mt-3 space-y-2.5 rounded-xl border border-navy-100 bg-navy-50/40 p-3">
          <div>
            <Label className="text-[11px] text-navy-600">المنتج الإضافي</Label>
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
                value={value.price || 0}
                onChange={(event) => set("price", Number(event.target.value) || 0)}
                className="mt-1 h-9 text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[11px] text-navy-600">العنوان المعروض</Label>
              <Input
                maxLength={90}
                placeholder="أضف العلبة الثانية بنصف السعر"
                value={value.title || ""}
                onChange={(event) => set("title", event.target.value)}
                className="mt-1 h-9 text-[12px]"
              />
            </div>
          </div>

          {selected ? (
            <p className="text-[10.5px] text-navy-400">
              سعره في المتجر {formatMoney(selected.price)} — السعر الذي تكتبه أعلاه هو ما يُحتسب في الطلب.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}