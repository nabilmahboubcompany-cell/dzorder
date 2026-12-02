import { useState } from "react";
import { Plus, Trash2, TrendingUp, Package, AlertTriangle, Percent, Truck, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/constants";

export default function PricingStockStep({ form, update, tiers, setTiers, rows = [], canWriteFinance, errors = {} }) {
  const [discountMode, setDiscountMode] = useState("percent");
  const [discountValue, setDiscountValue] = useState("");
  const price = Number(form.price) || 0;
  const cost = Number(form.cost_price) || 0;
  const compare = Number(form.compare_at_price) || 0;
  const margin = price > 0 ? Math.round(((price - cost) / price) * 100) : 0;
  const profit = price - cost;
  const discount = compare > price && compare > 0 ? Math.round(((compare - price) / compare) * 100) : 0;
  const variantStock = rows.reduce((sum, row) => sum + (Number(row.stock_quantity) || 0), 0);
  const stock = form.has_variants ? variantStock : Number(form.stock_quantity) || 0;

  const updateTier = (index, key, value) =>
    setTiers((prev) => prev.map((tier, i) => (i === index ? { ...tier, [key]: value } : tier)));

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-display text-[15px] font-semibold text-foreground">التسعير والهامش</h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">الهامش يُحسب فوراً مع كل تغيير في السعر أو التكلفة.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>
              سعر البيع <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min="0"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              className={cn(errors.price && "border-destructive focus-visible:ring-destructive")}
            />
            {errors.price ? <p className="text-[11.5px] font-medium text-destructive">{errors.price}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label>السعر المقارن</Label>
            <Input
              type="number"
              min="0"
              value={form.compare_at_price}
              onChange={(event) => update("compare_at_price", event.target.value)}
              className={cn(errors.compare_at_price && "border-destructive focus-visible:ring-destructive")}
            />
            {errors.compare_at_price ? (
              <p className="text-[11.5px] font-medium text-destructive">{errors.compare_at_price}</p>
            ) : discount > 0 ? (
              <p className="text-[11px] font-semibold text-emerald-600">خصم ظاهر: {discount}%</p>
            ) : null}
          </div>

          {canWriteFinance ? (
            <div className="space-y-1.5">
              <Label>تكلفة الشراء</Label>
              <Input
                type="number"
                min="0"
                value={form.cost_price}
                onChange={(event) => update("cost_price", event.target.value)}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label>سعر الجملة</Label>
            <Input
              type="number"
              min="0"
              value={form.wholesale_price}
              onChange={(event) => update("wholesale_price", event.target.value)}
            />
            <p className="text-[10.5px] text-muted-foreground">سعر مرجعي للطلبات بالكميات الكبيرة.</p>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>هامش الربح</Label>
            <div className="flex h-10 items-center justify-between rounded-md border border-border bg-paper-2 px-3">
              <span className={cn("num text-[14px] font-bold", margin >= 0 ? "text-emerald-600" : "text-destructive")}>
                {price > 0 ? `${margin}%` : "—"}
              </span>
              <span className="num text-[11.5px] text-muted-foreground">
                {price > 0 ? `${formatMoney(profit)} ربح للقطعة` : "أدخل سعر البيع"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-border bg-paper-2/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
              <TrendingUp className="h-3.5 w-3.5 text-primary" /> خصومات الكمية
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1 text-[11px]"
              onClick={() => setTiers((prev) => [...prev, { min_quantity: 2, price: "", label: "", badge: "" }])}
            >
              <Plus className="h-3 w-3" /> شريحة
            </Button>
          </div>
          {tiers.length === 0 ? (
            <p className="text-[11.5px] text-muted-foreground">أضف شرائح مثل «2 = 2,400 دج» لتشجيع الطلبات المتعددة.</p>
          ) : (
            <div className="space-y-2">
              {tiers.map((tier, index) => (
                <div key={index} className="grid grid-cols-[0.6fr_1fr_1fr_auto] gap-2">
                  <Input
                    type="number"
                    min="2"
                    placeholder="الكمية"
                    value={tier.min_quantity}
                    onChange={(event) => updateTier(index, "min_quantity", event.target.value)}
                  />
                  <Input
                    type="number"
                    min="0"
                    placeholder="السعر"
                    value={tier.price}
                    onChange={(event) => updateTier(index, "price", event.target.value)}
                  />
                  <Input
                    placeholder="وسم (اختياري)"
                    value={tier.label}
                    onChange={(event) => updateTier(index, "label", event.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive"
                    onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
                    aria-label="حذف الشريحة"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Ticket className="h-4 w-4 text-primary" /> العروض
        </h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          تُحفظ مع المنتج وتُدار من هنا في أي وقت بعد إنشائه.
        </p>

        <div className="mt-3 flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div className="flex items-start gap-2">
            <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <div>
              <p className="text-[12.5px] font-medium text-foreground">توصيل مجاني لهذا المنتج</p>
              <p className="text-[11px] text-muted-foreground">يُصفّر سعر التوصيل في الطلب مهما كانت الولاية.</p>
            </div>
          </div>
          <Switch checked={form.free_delivery === true} onCheckedChange={(value) => update("free_delivery", value)} />
        </div>

        <div className="mt-3 rounded-md border border-border p-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
            <Percent className="h-3.5 w-3.5 text-primary" /> تخفيض (يُحسب كسعر قديم للمقارنة)
          </p>
          <div className="mt-2 grid grid-cols-[0.9fr_1fr_auto] gap-2">
            <Select value={discountMode} onValueChange={setDiscountMode}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">نسبة %</SelectItem>
                <SelectItem value="amount">مبلغ دج</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="number"
              min="0"
              value={discountValue}
              onChange={(event) => setDiscountValue(event.target.value)}
              placeholder={discountMode === "percent" ? "20" : "500"}
            />
            <Button
              type="button"
              variant="outline"
              className="h-9"
              onClick={() => {
                const value = Number(discountValue) || 0;
                if (!price || value <= 0) {
                  update("compare_at_price", 0);
                  return;
                }
                const next =
                  discountMode === "percent"
                    ? Math.round(price / (1 - Math.min(value, 90) / 100))
                    : Math.round(price + value);
                update("compare_at_price", next);
                setDiscountValue("");
              }}
            >
              تطبيق
            </Button>
          </div>
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">
            السعر القديم الحالي: <b className="num">{formatMoney(compare)}</b> — يظهر مشطوباً بجانب السعر.
          </p>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">كود خصم مرتبط بالمنتج</Label>
            <Input
              dir="ltr"
              value={form.coupon_code}
              maxLength={24}
              onChange={(event) => update("coupon_code", event.target.value.toUpperCase())}
              placeholder="SUMMER20"
            />
            <p className="text-[10.5px] text-muted-foreground">
              يُطبّق تلقائياً في نموذج الطلب إذا كان الكود فعالاً في المتجر.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">أقصى كمية في الطلب</Label>
            <Input
              type="number"
              min="0"
              value={form.max_quantity_per_order}
              onChange={(event) => update("max_quantity_per_order", event.target.value)}
            />
            <p className="text-[10.5px] text-muted-foreground">صفر = بلا حد (حتى 50).</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Package className="h-4 w-4 text-primary" /> المخزون والتتبع
        </h3>

        <div className="mt-3 flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div>
            <p className="text-[12.5px] font-medium text-foreground">تتبّع المخزون</p>
            <p className="text-[11px] text-muted-foreground">عند الإيقاف يُعد المنتج متوفراً دائماً.</p>
          </div>
          <Switch checked={form.track_inventory} onCheckedChange={(value) => update("track_inventory", value)} />
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">الكمية في المخزون</Label>
            <Input
              type="number"
              min="0"
              value={form.has_variants ? stock : form.stock_quantity}
              onChange={(event) => update("stock_quantity", event.target.value)}
              disabled={!form.track_inventory || form.has_variants}
            />
            {form.has_variants ? (
              <p className="text-[10.5px] text-muted-foreground">محسوبة من مجموع التركيبات ({rows.length}).</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">حد التنبيه</Label>
            <Input
              type="number"
              min="0"
              value={form.low_stock_threshold}
              onChange={(event) => update("low_stock_threshold", event.target.value)}
            />
            <p className="text-[10.5px] text-muted-foreground">ينبّهك عندما ينزل المخزون لهذا الرقم.</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">SKU</Label>
            <Input dir="ltr" value={form.sku} onChange={(event) => update("sku", event.target.value)} placeholder="SKU-001" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">الباركود</Label>
            <Input
              dir="ltr"
              value={form.barcode}
              onChange={(event) => update("barcode", event.target.value)}
              placeholder="6130000000000"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-[12.5px] font-medium text-foreground">إخفاء آلي عند النفاد</p>
              <p className="text-[11px] text-muted-foreground">يختفي المنتج من المتجر تلقائياً عندما يصبح المخزون صفراً.</p>
            </div>
          </div>
          <Switch
            checked={form.hide_when_out_of_stock}
            onCheckedChange={(value) => update("hide_when_out_of_stock", value)}
          />
        </div>
      </div>
    </div>
  );
}