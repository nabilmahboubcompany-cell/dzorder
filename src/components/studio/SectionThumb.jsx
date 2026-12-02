import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import { createSection } from "@/lib/theme-sections";
import { storeDir } from "@/lib/storefront-i18n";
import { themeStyle } from "@/lib/storefront-theme";

// معاينة مصغّرة حقيقية: القسم نفسه يُرسم بمكوّنه الحقيقي ثم يُصغَّر.
const SCALE = 0.3;

export default function SectionThumb({ type, store, products, categories, theme, ctx = {}, t, height = 168 }) {
  const fresh = createSection(type);
  if (!fresh) return null;

  return (
    <div className="pointer-events-none overflow-hidden rounded-md border border-border bg-white" style={{ height }}>
      <div
        dir={storeDir(store)}
        style={{ width: `${100 / SCALE}%`, transform: `scale(${SCALE})`, transformOrigin: "top right" }}
      >
        <div style={themeStyle(theme)}>
          <SectionsRenderer
            sections={[fresh]}
            surface="home"
            ctx={ctx}
            store={store}
            products={products}
            categories={categories}
            theme={theme}
            t={t}
          />
        </div>
      </div>
    </div>
  );
}