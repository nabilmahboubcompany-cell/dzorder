import { useState } from "react";
import { BadgeCheck, Plus, Search, Settings2, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ListEditor from "./ListEditor";
import ProductSettingsDialog from "./ProductSettingsDialog";
import SeoDialog from "./SeoDialog";

const STATUS_OPTIONS = [
  { value: "published", label: "منشور" },
  { value: "draft", label: "مسودة" },
  { value: "scheduled", label: "نشر مجدول" },
];

export default function SideColumn({ form, update, categories = [], brands = [], storeSlug, productId, onAddCategory, errors = {} }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [tagText, setTagText] = useState((form.tags || []).join(", "));

  const commitTags = () =>
    update(
      "tags",
      tagText.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
    );

  const addCategory = async () => {
    const name = newCategory.trim();
    if (!name) return;
    const id = await onAddCategory?.(name);
    if (id) update("category_id", id);
    setNewCategory("");
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-display text-[14px] font-semibold text-foreground">الحالة</h2>
        <div className="mt-2 space-y-2">
          <Select value={form.publish_status} onValueChange={(value) => update("publish_status", value)}>
            <SelectTrigger className="h-9">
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
          {form.publish_status === "scheduled" ? (
            <div className="space-y-1">
              <Label className="text-[11px]">موعد النشر</Label>
              <Input
                type="datetime-local"
                value={form.publish_at || ""}
                onChange={(event) => update("publish_at", event.target.value)}
                className="h-8"
              />
              {errors.publish_at ? <p className="text-[11px] text-destructive">{errors.publish_at}</p> : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-display text-[14px] font-semibold text-foreground">التنظيم</h2>

        <div className="mt-2 space-y-1.5">
          <Label className="text-[11.5px]">الماركة</Label>
          <Input
            list="product-brand-options"
            value={form.brand || ""}
            maxLength={60}
            onChange={(event) => update("brand", event.target.value)}
            placeholder="اختر ماركة أو اكتب جديدة"
            className="h-8"
          />
          <datalist id="product-brand-options">
            {brands.map((brand) => (
              <option key={brand} value={brand} />
            ))}
          </datalist>
        </div>

        <div className="mt-2 space-y-1.5">
          <Label className="text-[11.5px]">التصنيف</Label>
          <Select
            value={form.category_id || "__none"}
            onValueChange={(value) => update("category_id", value === "__none" ? "" : value)}
          >
            <SelectTrigger className="h-8 text-[12px]">
              <SelectValue placeholder="بلا تصنيف" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">بلا تصنيف</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-1">
            <Input
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="تصنيف جديد"
              className="h-8 text-[11.5px]"
            />
            <Button type="button" size="icon" variant="outline" className="h-8 w-8 shrink-0" onClick={addCategory} aria-label="إضافة تصنيف">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-2 space-y-1.5">
          <Label className="text-[11.5px]">الوسوم</Label>
          <div className="relative">
            <Tag className="pointer-events-none absolute start-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              onBlur={commitTags}
              placeholder="صيف, رياضة, هدية"
              className="h-8 ps-7 text-[11.5px]"
            />
          </div>
          <p className="text-[10px] text-muted-foreground">افصل بين الوسوم بفاصلة.</p>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex w-full items-start justify-between gap-2 text-start"
        >
          <div>
            <h2 className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-foreground">
              <Settings2 className="h-3.5 w-3.5 text-primary" /> إعدادات المنتج
            </h2>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
              <BadgeCheck className="h-3 w-3 text-emerald-600" />
              {form.follow_store_settings === false ? "إعدادات خاصة بهذا المنتج" : "يتبع إعدادات المتجر"}
            </p>
          </div>
          <span className="rounded-md border border-border px-2 py-1 text-[10.5px] text-muted-foreground">تعديل</span>
        </button>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-display text-[14px] font-semibold text-foreground">حقول مخصصة</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">تظهر في تبويب المواصفات بصفحة المنتج.</p>
        <div className="mt-2">
          <ListEditor
            items={form.custom_fields || []}
            onChange={(items) => update("custom_fields", items)}
            addLabel="إضافة حقل"
            firstPlaceholder="الاسم"
            secondPlaceholder="القيمة"
          />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" /> مميزات المنتج
        </h2>
        <div className="mt-2">
          <ListEditor
            items={form.features || []}
            onChange={(items) => update("features", items)}
            single
            addLabel="إضافة ميزة"
            firstPlaceholder="ميزة تظهر في صفحة المنتج"
          />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-foreground">
            <Search className="h-3.5 w-3.5 text-primary" /> الظهور في نتائج البحث
          </h2>
          <Button type="button" size="sm" variant="outline" className="h-7 text-[10.5px]" onClick={() => setSeoOpen(true)}>
            تعديل
          </Button>
        </div>

        <div className="mt-2 rounded-md border border-border bg-paper-2/60 p-2.5">
          <p className="line-clamp-1 text-[11.5px] font-semibold text-primary">
            {form.seo_title || form.name || "عنوان المنتج"}
          </p>
          <p dir="ltr" className="mt-0.5 truncate text-[10px] text-emerald-700">
            /shop/{storeSlug || "store"}/{form.slug || "product-slug"}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">
            {form.seo_description || form.short_description || "أضف وصفاً يظهر تحت العنوان في نتائج البحث."}
          </p>
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
          محركات البحث قد تعرض نصاً مختلفاً حسب استعلام الزبون.
        </p>
      </section>

      <ProductSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} form={form} update={update} />
      <SeoDialog
        open={seoOpen}
        onOpenChange={setSeoOpen}
        form={form}
        update={update}
        storeSlug={storeSlug}
        productId={productId}
      />
    </div>
  );
}