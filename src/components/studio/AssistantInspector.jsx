import { Sparkles } from "lucide-react";
import GeneralInspector from "@/components/studio/GeneralInspector";
import SeoInspector from "@/components/studio/SeoInspector";

const TIPS = [
  "ابدأ بقسم واحد واضح في الأعلى، واترك بقية الصفحة للتفاصيل.",
  "نص الزر قصير: فعل واحد مثل «اطلب الآن».",
  "اختبر الصفحة على الهاتف قبل النشر، فمعظم الزبائن يشترون من الهاتف.",
];

// تبويب «المساعد»: الإعدادات العامة وSEO في مكان واحد، مع ملاحظات قصيرة للنشر.
export default function AssistantInspector({
  general,
  onGeneralChange,
  seo,
  onSeoChange,
  slug,
  onSlugChange,
  slugEditable,
  onSaveSeo,
  savingSeo,
  storeName,
  surface,
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-md border border-primary/30 bg-accent px-3 py-2.5">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-accent-foreground">
          <Sparkles className="h-3.5 w-3.5" /> مساعدة سريعة
        </p>
        <ul className="mt-1.5 space-y-1">
          {TIPS.map((tip) => (
            <li key={tip} className="text-[11px] leading-relaxed text-accent-foreground/85">
              · {tip}
            </li>
          ))}
        </ul>
      </div>

      {general ? (
        <section>
          <h3 className="mb-2 text-[12px] font-semibold text-foreground">إعدادات عامة</h3>
          <GeneralInspector general={general} onChange={onGeneralChange} />
        </section>
      ) : null}

      <section className="border-t border-border pt-4">
        <h3 className="mb-2 text-[12px] font-semibold text-foreground">ظهور الصفحة في البحث</h3>
        <SeoInspector
          seo={seo}
          onChange={onSeoChange}
          slug={slug}
          onSlugChange={onSlugChange}
          slugEditable={slugEditable}
          onSave={onSaveSeo}
          saving={savingSeo}
          storeName={storeName}
          surface={surface}
        />
      </section>
    </div>
  );
}