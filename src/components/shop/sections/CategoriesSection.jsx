import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// الأقسام: بطاقات مبنية من أقسام المتجر الحقيقية، وصورة كل قسم من أول منتج
// له صورة داخل القسم نفسه — لا صور ولا أعداد مُختلقة.
const COLUMNS = {
  "2": "sm:grid-cols-2",
  "3": "sm:grid-cols-2 lg:grid-cols-3",
  "4": "sm:grid-cols-2 lg:grid-cols-4",
};

export default function CategoriesSection({ section, store, products = [], categories = [], theme, t }) {
  const values = section.values;
  const look = lookFor(theme);

  const cards = categories
    .filter((category) => category.slug)
    .map((category) => {
      const items = products.filter((product) => product.category_id === category.id);
      const withImage = items.find((product) => product.images?.[0]);
      return { ...category, count: items.length, image: withImage?.images?.[0] || "" };
    })
    .slice(0, values.limit || 6);

  if (!cards.length) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading
        title={values.title || t("featured_categories")}
        description={values.subtitle}
        theme={theme}
      />

      <div className={cn("mt-5 grid grid-cols-2 gap-3", COLUMNS[values.columns] || COLUMNS["3"])}>
        {cards.map((category) => (
          <Link
            key={category.id}
            to="/shop/$slug/category/$categorySlug"
            params={{ slug: store.slug, categorySlug: category.slug }}
            className={cn(
              "group relative block overflow-hidden bg-black/[0.04]",
              look.card,
              radiusClassFor(theme),
            )}
          >
            {category.image ? (
              <Image
                src={category.image}
                alt={category.name}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.04]"
              />
            ) : (
              <div className="aspect-[4/3] w-full" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <p className="font-display text-[13.5px] font-bold leading-tight text-white">{category.name}</p>
              {values.show_count ? (
                <p className="mt-0.5 text-[11px] text-white/75">
                  {t("products_in_category").replace("{x}", category.count)}
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}