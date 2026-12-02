import { useMemo, useState } from "react";
import { Package, Search, X } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import ProductCard from "@/components/shop/ProductCard";
import { gridClassFor, lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ProductsSection({ section, store, products = [], categories = [], theme, t, onAdd }) {
  const values = section.values;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const look = lookFor(theme);

  const featuredIds = useMemo(() => new Set(store.featured_product_ids || []), [store.featured_product_ids]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const base =
      values.source === "featured"
        ? products.filter((product) => featuredIds.has(product.id))
        : values.source === "best_selling"
          ? [...products].sort((a, b) => (Number(b.sold_count) || 0) - (Number(a.sold_count) || 0))
          : values.source === "new_arrivals"
            ? [...products].sort(
                (a, b) => new Date(b.created_date || 0).getTime() - new Date(a.created_date || 0).getTime(),
              )
            : products;
    return base
      .filter((product) => {
        const matchCategory = category === "all" || product.category_id === category;
        const matchTerm = !term || `${product.name} ${product.short_description}`.toLowerCase().includes(term);
        return matchCategory && matchTerm;
      })
      .slice(0, values.limit);
  }, [products, featuredIds, values.source, values.limit, search, category]);

  const card = (product) => (
    <ProductCard
      key={product.id}
      product={product}
      storeSlug={store.slug}
      theme={theme}
      layout={theme.layout}
      onAdd={onAdd}
      t={t}
    />
  );

  return (
    <section id="products" className={cn("scroll-mt-24 pt-8", look.section)}>
      <SectionHeading title={values.title || t("our_products")} description={values.subtitle} theme={theme} />

      {values.show_search || (values.show_categories && categories.length > 0) ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {values.show_search ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("search_placeholder")}
                className={cn(
                  "w-full border border-black/10 bg-white py-2.5 pe-9 ps-9 text-[13px] outline-none transition-colors focus:border-black/30",
                  look.chip,
                )}
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={t("remove")}
                  className="absolute end-2.5 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full bg-black/5 text-black/50 hover:bg-black/10"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          ) : (
            <span />
          )}

          {values.show_categories && categories.length > 0 ? (
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {[{ id: "all", name: t("all_categories") }, ...categories].map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={cn(
                      "shrink-0 border px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                      look.chip,
                      active
                        ? "border-transparent text-white"
                        : "border-black/10 bg-white text-black/60 hover:border-black/25 hover:text-black/85",
                    )}
                    style={active ? { backgroundColor: "var(--shop-primary)" } : undefined}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={cn("mt-4", gridClassFor(theme))}>
        {visible.length === 0 ? (
          <div
            className={cn(
              "col-span-full border border-dashed border-black/15 bg-white/60 py-16 text-center",
              radiusClassFor(theme),
            )}
          >
            <Package className="mx-auto h-8 w-8 text-black/25" strokeWidth={1.5} />
            <p className="mt-3 text-[13px] text-black/45">{t("no_products")}</p>
          </div>
        ) : (
          visible.map(card)
        )}
      </div>
    </section>
  );
}