import { useState } from "react";
import { Layers, Plus, Ruler, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImageUploader from "@/components/media/ImageUploader";
import RichTextEditor from "@/components/products/RichTextEditor";
import VariantsMatrix from "./VariantsMatrix";
import QuantityTiersEditor from "./QuantityTiersEditor";
import CrossSellPicker from "./CrossSellPicker";
import { cn } from "@/lib/utils";

export default function MainColumn({
  form,
  update,
  rows,
  setRows,
  options,
  setOptions,
  tiers,
  setTiers,
  products,
  crossSell,
  setCrossSell,
  errors = {},
}) {
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [showOffers, setShowOffers] = useState(tiers.length > 0);
  const [showVariants, setShowVariants] = useState(form.has_variants === true);

  const toggleVariants = () => {
    const next = !showVariants;
    setShowVariants(next);
    update("has_variants", next);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label>
            عنوان المنتج <span className="text-destructive">*</span>
          </Label>
          <Input
            value={form.name}
            maxLength={120}
            onChange={(event) => update("name", event.target.value)}
            placeholder="مثال: حقيبة ظهر رياضية"
            className={cn(errors.name && "border-destructive")}
          />
          {errors.name ? <p className="text-[11px] text-destructive">{errors.name}</p> : null}
        </div>

        <div className="mt-3 space-y-1.5">
          <Label className="text-[12px]">وصف قصير</Label>
          <Input
            value={form.short_description || ""}
            maxLength={300}
            onChange={(event) => update("short_description", event.target.value)}
            placeholder="سطر يظهر تحت اسم المنتج وفي البطاقة"
          />
        </div>

        <div className="mt-3 space-y-1.5">
          <Label className="text-[12px]">الوصف الكامل</Label>
          <RichTextEditor value={form.description} onChange={(html) => update("description", html)} />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-display text-[14.5px] font-semibold text-foreground">الصور</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">الصورة الأولى هي الرئيسية وتظهر في البطاقة.</p>
        <div className="mt-3">
          <ImageUploader value={form.images || []} onChange={(images) => update("images", images)} max={8} sortable />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-display text-[14.5px] font-semibold text-foreground">التسعير والمخزون</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">
              السعر الحالي <span className="text-destructive">*</span>
            </Label>
            <Input
              type="number"
              min="0"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              className={cn(errors.price && "border-destructive")}
            />
            {errors.price ? <p className="text-[11px] text-destructive">{errors.price}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">السعر القديم (مشطوب)</Label>
            <Input
              type="number"
              min="0"
              value={form.compare_at_price}
              onChange={(event) => update("compare_at_price", event.target.value)}
              className={cn(errors.compare_at_price && "border-destructive")}
            />
            {errors.compare_at_price ? (
              <p className="text-[11px] text-destructive">{errors.compare_at_price}</p>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">اتركه فارغاً إن لم يكن هناك خصم.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">SKU</Label>
            <Input dir="ltr" value={form.sku} onChange={(event) => update("sku", event.target.value)} placeholder="SKU-001" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">الوزن (غرام)</Label>
            <Input
              type="number"
              min="0"
              value={form.weight_grams}
              onChange={(event) => update("weight_grams", event.target.value)}
            />
          </div>
          {!form.has_variants ? (
            <div className="space-y-1.5">
              <Label className="text-[12px]">الكمية في المخزون</Label>
              <Input
                type="number"
                min="0"
                value={form.stock_quantity}
                onChange={(event) => update("stock_quantity", event.target.value)}
                disabled={form.track_inventory === false}
              />
            </div>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11.5px]" onClick={() => setDimensionsOpen(true)}>
            <Ruler className="h-3.5 w-3.5" /> إضافة أبعاد الطرد
          </Button>
          <Button
            type="button"
            variant={showVariants ? "secondary" : "outline"}
            size="sm"
            className="h-8 gap-1.5 text-[11.5px]"
            onClick={toggleVariants}
          >
            <Layers className="h-3.5 w-3.5" /> إضافة خيار
          </Button>
          <Button
            type="button"
            variant={showOffers ? "secondary" : "outline"}
            size="sm"
            className="h-8 gap-1.5 text-[11.5px]"
            onClick={() => setShowOffers((prev) => !prev)}
          >
            <Ticket className="h-3.5 w-3.5" /> العروض
          </Button>
          <span className="num self-center text-[10.5px] text-muted-foreground">
            {(form.dimensions?.length_cm || 0)}×{(form.dimensions?.width_cm || 0)}×{(form.dimensions?.height_cm || 0)} سم
          </span>
        </div>
      </section>

      {showVariants ? (
        <VariantsMatrix
          options={options}
          setOptions={setOptions}
          rows={rows}
          setRows={setRows}
          images={form.images || []}
          basePrice={Number(form.price) || 0}
        />
      ) : null}

      {showOffers ? <QuantityTiersEditor tiers={tiers} setTiers={setTiers} basePrice={Number(form.price) || 0} /> : null}

      <CrossSellPicker products={products} value={crossSell} onChange={setCrossSell} />

      <Dialog open={dimensionsOpen} onOpenChange={setDimensionsOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>أبعاد الطرد</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "length_cm", label: "الطول" },
              { key: "width_cm", label: "العرض" },
              { key: "height_cm", label: "الارتفاع" },
            ].map((field) => (
              <div key={field.key} className="space-y-1">
                <Label className="text-[11px]">{field.label} (سم)</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.dimensions?.[field.key] ?? 0}
                  onChange={(event) => update("dimensions", { ...form.dimensions, [field.key]: event.target.value })}
                  className="h-8"
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" className="h-8" onClick={() => setDimensionsOpen(false)}>
              تم
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}