import SectionHeading from "@/components/shop/SectionHeading";
import ProductCard from "@/components/shop/ProductCard";
import { gridClassFor, lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// الأكثر مبيعاً: ترتيب مبني على كميات الطلبات المسجّلة فعلاً في المتجر.
// منتج بلا مبيعات مسجّلة لا يظهر هنا، والقسم يختفي إن لم توجد بيانات.
export default function BestsellersSection({ section, store, products = [], theme, t, onAdd }) {
  const values = section.values;
  const look = lookFor(theme);

  const items = products
    .filter((product) => (product.sold_count || 0) > 0)
    .sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0))
    .slice(0, values.limit || 8);

  if (!items.length) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading
        title={values.title || t("best_sellers")}
        description={values.subtitle}
        theme={theme}
      />
      <div className={cn("mt-5", gridClassFor(theme))}>
        {items.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            storeSlug={store.slug}
            theme={theme}
            layout={theme.layout}
            onAdd={onAdd}
            t={t}
          />
        ))}
      </div>
    </section>
  );
}