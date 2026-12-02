import SectionsRenderer from "@/components/shop/sections/SectionsRenderer";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { themeStyle } from "@/lib/storefront-theme";

export default function PageCanvas({ sections, store, products, categories, theme, surface = "home", ctx = {} }) {
  const t = storeT(store);

  return (
    <div dir={storeDir(store)} style={themeStyle(theme)} className="bg-white pb-8">
      <SectionsRenderer
        sections={sections}
        surface={surface}
        ctx={ctx}
        store={store}
        products={products}
        categories={categories}
        theme={theme}
        t={t}
        onAdd={() => {}}
      />
    </div>
  );
}