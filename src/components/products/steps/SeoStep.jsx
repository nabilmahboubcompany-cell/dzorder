import { Search, Share2 } from "lucide-react";
import ImageUploader from "@/components/media/ImageUploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export default function SeoStep({ form, update, errors = {}, store }) {
  const title = form.seo_title || form.name || "عنوان المنتج";
  const description = form.seo_description || form.short_description || "وصف المنتج يظهر هنا في نتائج البحث.";
  const slug = form.slug || "product-slug";
  const domain = `${store?.slug || "store"}.dzorder.app`;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Search className="h-4 w-4 text-primary" /> تحسين محركات البحث
        </h3>

        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">عنوان الصفحة</Label>
            <Input
              value={form.seo_title}
              maxLength={70}
              onChange={(event) => update("seo_title", event.target.value)}
              placeholder={form.name || "عنوان يظهر في جوجل"}
            />
            <p className="num text-[10.5px] text-muted-foreground">{form.seo_title.length}/70</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">وصف الصفحة</Label>
            <Input
              value={form.seo_description}
              maxLength={180}
              onChange={(event) => update("seo_description", event.target.value)}
              placeholder="وصف مختصر يظهر في نتائج البحث"
            />
            <p className="num text-[10.5px] text-muted-foreground">{form.seo_description.length}/180</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">رابط المنتج (Slug)</Label>
            <Input
              dir="ltr"
              value={form.slug}
              maxLength={100}
              onChange={(event) => {
                update("slug", event.target.value);
                update("slug_touched", true);
              }}
              placeholder="summer-dress"
              className={cn(errors.slug && "border-destructive")}
            />
            <p className="truncate text-[10.5px] text-muted-foreground" dir="ltr">
              /shop/{store?.slug || "store"}/{slug}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12px]">صورة المشاركة</Label>
            <ImageUploader
              value={form.share_image ? [form.share_image] : []}
              onChange={(next) => update("share_image", next[0] || "")}
              max={1}
              hint="تظهر عند مشاركة الرابط على فيسبوك وواتساب — يُفضّل 1200×630."
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
          <Share2 className="h-4 w-4 text-primary" /> معاينة النتيجة
        </h3>

        <div className="mt-3 space-y-4">
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">في Google</p>
            <div className="rounded-lg border border-border bg-white p-3" dir="rtl">
              <p className="truncate text-[11.5px] text-[#4d5156]" dir="ltr">
                {domain} › shop › {slug}
              </p>
              <p className="mt-1 line-clamp-2 text-[16px] leading-snug text-[#1a0dab]">{title}</p>
              <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#4d5156]">{description}</p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">على الشبكات الاجتماعية</p>
            <div className="overflow-hidden rounded-lg border border-border bg-white">
              <div className="aspect-[1.91/1] w-full bg-paper-2">
                {form.share_image || form.images?.[0] ? (
                  <img
                    src={form.share_image || form.images[0]}
                    alt="معاينة المشاركة"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-[11px] text-muted-foreground">
                    صورة المشاركة تظهر هنا
                  </div>
                )}
              </div>
              <div className="space-y-0.5 p-3" dir="rtl">
                <p className="text-[10px] uppercase tracking-wide text-[#606770]" dir="ltr">
                  {domain}
                </p>
                <p className="line-clamp-2 text-[13.5px] font-semibold text-[#1d2129]">{title}</p>
                <p className="line-clamp-2 text-[11.5px] text-[#606770]">{description}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}