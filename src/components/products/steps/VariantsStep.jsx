import { useState } from "react";
import { Layers, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { autoSku, buildCombinations, emptyRow } from "@/lib/product-wizard";
import VariantsBulkDialog from "@/components/products/VariantsBulkDialog";

const keyOf = (row) => `${row.size || ""}|${row.color || ""}|${row.weight || ""}`;

export default function VariantsStep({ form, update, rows, setRows, options, setOptions, images = [], errors = {} }) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const patchRow = (index, key, value) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  const totalStock = rows.reduce((sum, row) => sum + (Number(row.stock_quantity) || 0), 0);

  const applyBulk = (payload) =>
    setRows((prev) =>
      prev.map((row) => {
        const next = { ...row };
        const base = Number(row.price_override) || Number(form.price) || 0;
        if (payload.price_mode === "set") next.price_override = payload.price_value;
        if (payload.price_mode === "increase_percent")
          next.price_override = Math.round(base * (1 + payload.price_value / 100));
        if (payload.price_mode === "decrease_percent")
          next.price_override = Math.round(base * (1 - payload.price_value / 100));
        const stock = Number(row.stock_quantity) || 0;
        if (payload.stock_mode === "set") next.stock_quantity = payload.stock_value;
        if (payload.stock_mode === "add") next.stock_quantity = stock + payload.stock_value;
        return next;
      }),
    );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-foreground">الخيارات والتركيبات</h3>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              اكتب الخصائص ثم ولّد المصفوفة: لكل تركيبة SKU وسعر ومخزون وصورة مستقلة.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="has-variants" className="text-[11.5px] text-muted-foreground">
              منتج بخيارات
            </Label>
            <Switch
              id="has-variants"
              checked={form.has_variants}
              onCheckedChange={(value) => update("has_variants", value)}
            />
          </div>
        </div>

        {!form.has_variants ? (
          <p className="mt-4 rounded-md border border-dashed border-line-strong px-3 py-6 text-center text-[12px] text-muted-foreground">
            المنتج يُباع كقطعة واحدة. فعّل «منتج بخيارات» لإضافة مقاسات أو ألوان أو أوزان.
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-[11.5px]">المقاسات</Label>
                <Input
                  placeholder="S, M, L"
                  value={options.sizes}
                  onChange={(event) => setOptions((prev) => ({ ...prev, sizes: event.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">الألوان</Label>
                <Input
                  placeholder="أحمر, أزرق"
                  value={options.colors}
                  onChange={(event) => setOptions((prev) => ({ ...prev, colors: event.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">الأوزان</Label>
                <Input
                  placeholder="500غ, 1كغ"
                  value={options.weights}
                  onChange={(event) => setOptions((prev) => ({ ...prev, weights: event.target.value }))}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[11.5px]"
                onClick={() => setRows((prev) => buildCombinations(options, prev))}
              >
                <Sparkles className="h-3.5 w-3.5" /> توليد المصفوفة
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-[11.5px]"
                onClick={() => setRows((prev) => [...prev, emptyRow()])}
              >
                <Plus className="h-3.5 w-3.5" /> سطر يدوي
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-[11.5px]"
                onClick={() =>
                  setRows((prev) =>
                    prev.map((row) => ({
                      ...row,
                      sku: row.sku || autoSku(row, form.sku || form.slug || form.name),
                    })),
                  )
                }
              >
                <Wand2 className="h-3.5 w-3.5" /> توليد SKU
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-[11.5px]"
                onClick={() => setBulkOpen(true)}
                disabled={!rows.length}
              >
                <Layers className="h-3.5 w-3.5" /> تعديل جماعي
              </Button>
              <span className="num ms-auto text-[11.5px] text-muted-foreground">
                {rows.length} تركيبة · {totalStock} قطعة
              </span>
            </div>

            {errors.variants ? (
              <p className="mt-2 text-[11.5px] font-medium text-destructive">{errors.variants}</p>
            ) : null}

            {rows.length === 0 ? (
              <p className="mt-3 rounded-md border border-dashed border-line-strong px-3 py-6 text-center text-[12px] text-muted-foreground">
                أدخل المقاسات أو الألوان ثم اضغط «توليد المصفوفة».
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[980px] text-[12px]">
                  <thead>
                    <tr className="border-b border-border text-[11px] text-muted-foreground">
                      <th className="p-1.5 text-start font-medium">المقاس</th>
                      <th className="p-1.5 text-start font-medium">اللون</th>
                      <th className="p-1.5 text-start font-medium">الوزن</th>
                      <th className="p-1.5 text-start font-medium">SKU</th>
                      <th className="p-1.5 text-start font-medium">السعر</th>
                      <th className="p-1.5 text-start font-medium">المقارن</th>
                      <th className="p-1.5 text-start font-medium">المخزون</th>
                      <th className="p-1.5 text-start font-medium">الحد الأدنى</th>
                      <th className="p-1.5 text-start font-medium">غرام</th>
                      <th className="p-1.5 text-start font-medium">الصورة</th>
                      <th className="p-1.5 text-center font-medium">مفعّل</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={row.id || keyOf(row) + index} className="border-b border-border/60 last:border-0">
                        <td className="p-1">
                          <Input className="h-8 w-16 text-[12px]" value={row.size} onChange={(e) => patchRow(index, "size", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input className="h-8 w-20 text-[12px]" value={row.color} onChange={(e) => patchRow(index, "color", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input className="h-8 w-20 text-[12px]" value={row.weight} onChange={(e) => patchRow(index, "weight", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input dir="ltr" className="h-8 w-32 text-[12px]" value={row.sku} onChange={(e) => patchRow(index, "sku", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input type="number" min="0" className="h-8 w-24 text-[12px]" placeholder={String(form.price || "الأساسي")} value={row.price_override} onChange={(e) => patchRow(index, "price_override", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input type="number" min="0" className="h-8 w-24 text-[12px]" value={row.compare_at_price} onChange={(e) => patchRow(index, "compare_at_price", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input type="number" min="0" className="h-8 w-20 text-[12px]" value={row.stock_quantity} onChange={(e) => patchRow(index, "stock_quantity", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input type="number" min="0" className="h-8 w-16 text-[12px]" placeholder="0" value={row.low_stock_threshold} onChange={(e) => patchRow(index, "low_stock_threshold", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Input type="number" min="0" className="h-8 w-20 text-[12px]" value={row.weight_grams} onChange={(e) => patchRow(index, "weight_grams", e.target.value)} />
                        </td>
                        <td className="p-1">
                          <Select
                            value={row.image_url || "none"}
                            onValueChange={(value) => patchRow(index, "image_url", value === "none" ? "" : value)}
                          >
                            <SelectTrigger className="h-8 w-24 text-[11.5px]">
                              <SelectValue placeholder="بدون" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">بدون</SelectItem>
                              {images.map((url, imageIndex) => (
                                <SelectItem key={url} value={url}>
                                  صورة {imageIndex + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="p-1 text-center">
                          <Switch checked={row.is_active !== false} onCheckedChange={(value) => patchRow(index, "is_active", value)} />
                        </td>
                        <td className="p-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={cn("h-7 w-7 text-destructive")}
                            onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                            aria-label="حذف التركيبة"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <VariantsBulkDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        count={rows.length}
        onApply={applyBulk}
      />
    </div>
  );
}