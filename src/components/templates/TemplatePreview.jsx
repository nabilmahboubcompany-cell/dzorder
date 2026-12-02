import { RotateCcw, Smartphone } from "lucide-react";
import PageCanvas from "@/components/studio/PageCanvas";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { Button } from "@/components/ui/button";

// معاينة حقيقية: نفس مكوّنات واجهة المتجر تُرسم داخل إطار، فما تراه هنا هو
// ما يراه الزبون تماماً (نفس الأقسام والهوية والألوان).
export default function TemplatePreview({ store, sections, products, categories, surface, sectionLabels = [], onReset }) {
  const theme = resolveStoreTheme(store);
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-border bg-white">
        <div className="flex items-center justify-between border-b border-border bg-paper-2 px-3 py-1.5">
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Smartphone className="h-3.5 w-3.5" /> معاينة {store.name}
          </span>
          <span className="num text-[10px] text-muted-foreground">{sections.length} قسم</span>
        </div>
        <div className="max-h-[520px] overflow-y-auto">
          <PageCanvas
            sections={sections}
            store={store}
            products={products}
            categories={categories}
            theme={theme}
            surface={surface}
            ctx={{}}
          />
        </div>
      </div>

      {onReset ? (
        <div className="rounded-lg border border-border">
          <p className="border-b border-border px-3 py-2 text-[12px] font-semibold text-foreground">أقسام الصفحة الحالية</p>
          <ul className="max-h-56 divide-y divide-border overflow-y-auto">
            {sections.map((section) => (
              <li key={section.id} className="flex items-center justify-between gap-2 px-3 py-1.5">
                <span className="truncate text-[11.5px] text-foreground">
                  {sectionLabels.find((item) => item.type === section.type)?.label || section.type}
                </span>
                <Button type="button" variant="ghost" size="sm" className="h-6 gap-1 px-1.5 text-[10.5px] text-muted-foreground" onClick={() => onReset(section)}>
                  <RotateCcw className="h-3 w-3" /> إعادة ضبط
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}