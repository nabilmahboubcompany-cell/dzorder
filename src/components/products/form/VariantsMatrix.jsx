import { useState } from "react";
import { Layers, RefreshCw, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image } from "@/components/ui/image";
import { buildCombinations } from "@/lib/product-wizard";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const OPTION_FIELDS = [
  { key: "sizes", label: "المقاسات", placeholder: "S, M, L" },
  { key: "colors", label: "الألوان", placeholder: "أحمر, أسود" },
  { key: "weights", label: "الأوزان", placeholder: "500غ, 1كغ" },
];

export default function VariantsMatrix({ options, setOptions, rows = [], setRows, images = [], basePrice = 0 }) {
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");

  const updateOption = (key, value) => setOptions((prev) => ({ ...prev, [key]: value }));
  const patch = (index, key, value) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  const regenerate = () => setRows((prev) => buildCombinations(options, prev));
  const applyBulk = (key, value) => {
    const next = value === "" ? "" : Math.max(0, Math.round(Number(value) || 0));
    if (next === "") return;
    setRows((prev) =>
      prev.map((row) => (key === "price_override" ? { ...row, price_override: next } : { ...row, stock_quantity: next })),
    );
  };

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="flex items-center gap-1.5 font-display text-[14.5px] font-semibold text-foreground">
            <Layers className="h-4 w-4 text-primary" /> مصفوفة المتغيرات
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            اكتب الخيارات ثم ولّد كل التركيبات تلقائياً — لكل تركيبة سعرها ومخزونها.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-[11.5px]" onClick={regenerate}>
          <Wand2 className="h-3.5 w-3.5" /> توليد التركيبات
        </Button>
      </div>

      <div className="grid gap-3 px-4 py-3 sm:grid-cols-3">
        {OPTION_FIELDS.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label className="text-[11.5px]">{field.label}</Label>
            <Input
              value={options[field.key] || ""}
              placeholder={field.placeholder}
              onChange={(event) => updateOption(field.key, event.target.value)}
              onBlur={regenerate}
            />
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="border-t border-border px-4 py-8 text-center text-[12px] text-muted-foreground">
          لا تركيبات بعد — اكتب خياراً واحداً على الأقل ثم اضغط «توليد التركيبات».
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2 border-t border-border bg-paper-2/50 px-4 py-2.5">
            <div className="space-y-1">
              <Label className="text-[10.5px]">سعر كل المتغيرات</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min="0"
                  value={bulkPrice}
                  onChange={(event) => setBulkPrice(event.target.value)}
                  className="h-8 w-24"
                  placeholder={String(basePrice || 0)}
                />
                <Button type="button" size="sm" variant="outline" className="h-8 text-[11px]" onClick={() => applyBulk("price_override", bulkPrice)}>
                  تطبيق
                </Button>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[10.5px]">مخزون كل المتغيرات</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min="0"
                  value={bulkStock}
                  onChange={(event) => setBulkStock(event.target.value)}
                  className="h-8 w-24"
                  placeholder="0"
                />
                <Button type="button" size="sm" variant="outline" className="h-8 text-[11px]" onClick={() => applyBulk("stock_quantity", bulkStock)}>
                  تطبيق
                </Button>
              </div>
            </div>
            <span className="num ms-auto text-[11px] text-muted-foreground">{rows.length} تركيبة</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[11.5px]">
              <thead className="bg-paper-2 text-[10.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-medium">التركيبة</th>
                  <th className="px-2 py-2 text-start font-medium">السعر</th>
                  <th className="px-2 py-2 text-start font-medium">المخزون</th>
                  <th className="px-2 py-2 text-start font-medium">الباركود</th>
                  <th className="px-2 py-2 text-start font-medium">الصورة</th>
                  <th className="px-2 py-2 text-center font-medium">مفعّل</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row, index) => (
                  <tr key={`${row.size}|${row.color}|${row.weight}|${row.id || index}`} className="align-middle">
                    <td className="px-3 py-1.5 font-medium text-foreground">
                      {[row.size, row.color, row.weight].filter(Boolean).join(" / ") || "—"}
                    </td>
                    <td className="px-2 py-1.5">
                      <Input
                        type="number"
                        min="0"
                        value={row.price_override ?? ""}
                        placeholder={String(basePrice || 0)}
                        onChange={(event) => patch(index, "price_override", event.target.value)}
                        className="h-8 w-24"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Input
                        type="number"
                        min="0"
                        value={row.stock_quantity ?? 0}
                        onChange={(event) => patch(index, "stock_quantity", event.target.value)}
                        className="h-8 w-20"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Input
                        dir="ltr"
                        value={row.barcode || ""}
                        onChange={(event) => patch(index, "barcode", event.target.value)}
                        className="h-8 w-32"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Select
                        value={row.image_url || "__none"}
                        onValueChange={(value) => patch(index, "image_url", value === "__none" ? "" : value)}
                      >
                        <SelectTrigger className="h-8 w-32 text-[11px]">
                          <SelectValue placeholder="صورة" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none">بلا صورة</SelectItem>
                          {(images || []).map((url, imageIndex) => (
                            <SelectItem key={url} value={url}>
                              صورة {imageIndex + 1}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <Switch
                        checked={row.is_active !== false}
                        onCheckedChange={(value) => patch(index, "is_active", value)}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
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
          <p className="border-t border-border px-4 py-2 text-[10.5px] text-muted-foreground">
            سعر المتغير يتجاوز سعر المنتج. المخزون الكلي يُحسب من مجموع التركيبات.{" "}
            {basePrice ? <span className="num">{formatMoney(basePrice)} سعر أساسي.</span> : null}
          </p>
        </>
      )}
    </div>
  );
}