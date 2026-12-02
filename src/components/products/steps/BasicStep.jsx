import { useState } from "react";
import { ListChecks, Plus, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { slugify } from "@/lib/constants";
import RichTextEditor from "@/components/products/RichTextEditor";

const STATUS_OPTIONS = [
  { value: "published", label: "نشط" },
  { value: "draft", label: "مسودة" },
];

export default function BasicStep({ form, update, categories, brands = [], onAddCategory, errors = {} }) {
  const [newCategory, setNewCategory] = useState("");
  const [featureDraft, setFeatureDraft] = useState("");
  const features = form.features || [];
  const customFields = form.custom_fields || [];

  const addFeature = () => {
    const clean = featureDraft.trim();
    if (!clean) return;
    update("features", [...features, clean].slice(0, 10));
    setFeatureDraft("");
  };

  const patchField = (index, key, value) =>
    update(
      "custom_fields",
      customFields.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="font-display text-[15px] font-semibold text-foreground">الأساسيات</h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">الاسم والوصف هما ما يراه الزبون أولاً في المتجر.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>
              اسم المنتج <span className="text-destructive">*</span>
            </Label>
            <Input
              value={form.name}
              maxLength={120}
              onChange={(event) => {
                update("name", event.target.value);
                if (!form.slug_touched) update("slug", slugify(event.target.value));
              }}
              placeholder="فستان صيفي"
              className={cn(errors.name && "border-destructive focus-visible:ring-destructive")}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name ? <p className="text-[11.5px] font-medium text-destructive">{errors.name}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label>الفئة</Label>
            <Select
              value={form.category_id || "none"}
              onValueChange={(value) => update("category_id", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="بدون فئة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون فئة</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end gap-2">
            <Input
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="فئة جديدة سريعة"
              className="h-9"
            />
            <Button
              type="button"
              variant="outline"
              className="h-9 shrink-0 gap-1"
              onClick={async () => {
                if (!newCategory.trim()) return;
                const id = await onAddCategory(newCategory.trim());
                if (id) update("category_id", id);
                setNewCategory("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> إضافة
            </Button>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>وصف قصير</Label>
            <Input
              value={form.short_description}
              onChange={(event) => update("short_description", event.target.value)}
              maxLength={300}
              placeholder="سطر واحد يظهر تحت اسم المنتج وفي المعاينة"
            />
            <p className="num text-[10.5px] text-muted-foreground">{form.short_description.length}/300</p>
          </div>

          <div className="space-y-1.5">
            <Label>الماركة</Label>
            <Input
              list="product-brands"
              value={form.brand}
              maxLength={60}
              onChange={(event) => update("brand", event.target.value)}
              placeholder="اكتب أو اختر ماركة"
            />
            <datalist id="product-brands">
              {brands.map((brand) => (
                <option key={brand} value={brand} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label>حالة المنتج</Label>
            <Select value={form.publish_status} onValueChange={(value) => update("publish_status", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>الوصف الكامل</Label>
            <RichTextEditor value={form.description} onChange={(html) => update("description", html)} />
            <p className="text-[11px] text-muted-foreground">
              محرر غني: عناوين، عريض، مائل، محاذاة، قوائم، اقتباس، وصور داخل الوصف.
            </p>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5 text-primary" /> مميزات المنتج
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {features.map((feature) => (
                <span
                  key={feature}
                  className="inline-flex items-center gap-1 rounded-full bg-paper-2 px-2.5 py-1 text-[11.5px]"
                >
                  {feature}
                  <button
                    type="button"
                    onClick={() => update("features", features.filter((item) => item !== feature))}
                    aria-label="حذف الميزة"
                  >
                    <X className="h-3 w-3 text-muted-foreground" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={featureDraft}
                maxLength={160}
                onChange={(event) => setFeatureDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addFeature();
                  }
                }}
                placeholder="مثال: قماش قطني 100% — ثم Enter"
              />
              <Button type="button" variant="outline" className="h-9 shrink-0 gap-1" onClick={addFeature}>
                <Plus className="h-3.5 w-3.5" /> إضافة
              </Button>
            </div>
            <p className="text-[10.5px] text-muted-foreground">تظهر كنقاط تحت عنوان المنتج في صفحة المنتج.</p>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> حقول مخصصة
            </Label>
            <div className="space-y-2">
              {customFields.map((row, index) => (
                <div key={index} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                  <Input
                    value={row.name || ""}
                    maxLength={60}
                    placeholder="الاسم (المادة)"
                    onChange={(event) => patchField(index, "name", event.target.value)}
                  />
                  <Input
                    value={row.value || ""}
                    maxLength={200}
                    placeholder="القيمة (قطن)"
                    onChange={(event) => patchField(index, "value", event.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive"
                    onClick={() => update("custom_fields", customFields.filter((_, i) => i !== index))}
                    aria-label="حذف الحقل"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 text-[11.5px]"
              disabled={customFields.length >= 12}
              onClick={() => update("custom_fields", [...customFields, { name: "", value: "" }])}
            >
              <Plus className="h-3.5 w-3.5" /> حقل مخصص
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}