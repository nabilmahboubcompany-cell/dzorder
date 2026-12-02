import { FUNNEL_STEP_TYPES } from "@/lib/conversion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NONE = "none";

// إعدادات الخطوة: النوع، الربط بالمحتوى، والانتقالات.
export default function FunnelStepSettings({ step, steps, products, themePages, onUpdate }) {
  const others = steps.filter((item) => item.id !== step.id);
  const set = (key, value) => onUpdate(step.id, { [key]: value });
  const targetValue = (value) => (value && others.some((item) => item.id === value) ? value : NONE);

  return (
    <div className="space-y-3 border-t border-border px-3 py-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-[11.5px]">نوع الخطوة</Label>
          <Select value={step.type} onValueChange={(value) => set("type", value)}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FUNNEL_STEP_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11.5px]">اسم الخطوة</Label>
          <Input value={step.label || ""} onChange={(event) => set("label", event.target.value)} maxLength={60} className="h-9" />
        </div>
      </div>

      {["product", "checkout", "upsell"].includes(step.type) ? (
        <div className="space-y-1.5">
          <Label className="text-[11.5px]">المنتج</Label>
          <Select value={step.product_id || NONE} onValueChange={(value) => set("product_id", value === NONE ? "" : value)}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="اختر منتجاً" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              <SelectItem value={NONE}>بدون</SelectItem>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {["landing", "product"].includes(step.type) ? (
        <div className="space-y-1.5">
          <Label className="text-[11.5px]">محتوى الخطوة (صفحة محفوظة)</Label>
          <Select
            value={step.theme_page_id || NONE}
            onValueChange={(value) => set("theme_page_id", value === NONE ? "" : value)}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="أقسام افتراضية" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              <SelectItem value={NONE}>أقسام افتراضية</SelectItem>
              {themePages.map((page) => (
                <SelectItem key={page.id} value={page.id}>
                  {page.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {step.type !== "thankyou" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">بعد هذه الخطوة</Label>
            <Select value={targetValue(step.next)} onValueChange={(value) => set("next", value === NONE ? "" : value)}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="الخطوة التالية" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>تلقائي</SelectItem>
                {others.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label || item.type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11.5px]">نص الزر</Label>
            <Input value={step.cta_text || ""} onChange={(event) => set("cta_text", event.target.value)} maxLength={40} className="h-9" />
          </div>
        </div>
      ) : null}

      {step.type === "upsell" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">بعد القبول</Label>
            <Select
              value={targetValue(step.on_accept)}
              onValueChange={(value) => set("on_accept", value === NONE ? "" : value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="تلقائي" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>تلقائي</SelectItem>
                {others.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label || item.type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">بعد الرفض</Label>
            <Select
              value={targetValue(step.on_reject)}
              onValueChange={(value) => set("on_reject", value === NONE ? "" : value)}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="تلقائي" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>تلقائي</SelectItem>
                {others.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label || item.type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ) : null}

      {["landing", "product"].includes(step.type) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">العنوان</Label>
            <Input value={step.headline || ""} onChange={(event) => set("headline", event.target.value)} maxLength={160} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11.5px]">العنوان الفرعي</Label>
            <Input value={step.subtitle || ""} onChange={(event) => set("subtitle", event.target.value)} maxLength={300} className="h-9" />
          </div>
        </div>
      ) : null}
    </div>
  );
}