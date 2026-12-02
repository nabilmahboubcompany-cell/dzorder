import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ImageUploader from "@/components/media/ImageUploader";
import SerpPreview from "@/components/studio/SerpPreview";

export default function SeoInspector({ seo, onChange, slug, onSlugChange, slugEditable, onSave, saving, storeName, surface }) {
  const basePath = surface === "landing" ? "/offer" : surface === "product" ? "/shop" : "/shop";

  return (
    <div className="space-y-3.5">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11.5px] font-medium text-muted-foreground">عنوان الصفحة</p>
          <span className="num text-[10px] text-muted-foreground">{String(seo.title || "").length}/70</span>
        </div>
        <Input
          value={seo.title || ""}
          maxLength={70}
          placeholder="عنوان يظهر في نتيجة البحث"
          onChange={(event) => onChange({ title: event.target.value })}
          className="h-9 text-[12px]"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11.5px] font-medium text-muted-foreground">الوصف</p>
          <span className="num text-[10px] text-muted-foreground">{String(seo.description || "").length}/160</span>
        </div>
        <Textarea
          rows={3}
          value={seo.description || ""}
          maxLength={160}
          placeholder="وصف مختصر يقنع الزائر بالضغط"
          onChange={(event) => onChange({ description: event.target.value })}
          className="text-[12px]"
        />
      </div>

      <div>
        <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">صورة المشاركة</p>
        <ImageUploader
          value={seo.image ? [seo.image] : []}
          onChange={(next) => onChange({ image: next[next.length - 1] || "" })}
          max={1}
          hint="تظهر عند مشاركة الصفحة على فيسبوك وواتساب."
        />
      </div>

      <div>
        <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">الرابط المختصر</p>
        <div className="flex items-center gap-1.5">
          <span className="num shrink-0 text-[11px] text-muted-foreground">{basePath}/</span>
          <Input
            value={slug || ""}
            maxLength={160}
            disabled={!slugEditable}
            placeholder="product-slug"
            onChange={(event) => onSlugChange(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            className="h-9 text-[12px]"
            dir="ltr"
          />
        </div>
        {slugEditable ? (
          <p className="mt-1 text-[10px] text-muted-foreground">حروف لاتينية وأرقام وشرطة فقط — تغييره يغيّر رابط الصفحة.</p>
        ) : (
          <p className="mt-1 text-[10px] text-muted-foreground">رابط الصفحة الرئيسية يتبع رابط المتجر من الإعدادات.</p>
        )}
      </div>

      <SerpPreview
        title={seo.title}
        description={seo.description}
        slug={slug}
        storeName={storeName}
        basePath={basePath}
      />

      <Button className="h-9 w-full gap-1.5 text-[12px]" onClick={onSave} disabled={saving}>
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        حفظ إعدادات SEO
      </Button>
    </div>
  );
}