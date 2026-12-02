import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const money = (value) => `${Number(value || 0).toLocaleString("en-US")} د.ج`;

export default function RelatedSection({ section, products = [], store = {}, theme, ctx = {} }) {
  const v = section.values || {};
  const current = ctx.product || null;
  const pool = products.filter((product) => product.id !== current?.id);
  const sameCategory = current?.category_id ? pool.filter((product) => product.category_id === current.category_id) : [];
  const items = (sameCategory.length ? sameCategory : pool).slice(0, v.limit || 4);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {items.map((product) => (
          <a
            key={product.id}
            href={`/shop/${store.slug}/${product.slug || product.id}`}
            className={cn("block overflow-hidden bg-[color:var(--shop-card)]", look.card, radiusClassFor(theme))}
          >
            {product.images?.[0] ? (
              <img src={product.images[0]} alt={product.name} loading="lazy" className="aspect-square w-full object-cover" />
            ) : (
              <div className={cn("aspect-square w-full", look.surface)} />
            )}
            <div className="p-2.5">
              <p className={cn("truncate text-[12px] font-semibold", look.ink)}>{product.name}</p>
              <p className="num mt-0.5 text-[12px] font-bold" style={{ color: "var(--shop-primary)" }}>
                {money(product.price)}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}