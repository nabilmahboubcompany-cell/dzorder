import { useMemo, useState } from "react";
import { Package, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import ProductCard from "@/components/shop/ProductCard";
import { useCart } from "@/lib/cart";
import { trackPixel } from "@/lib/pixels";
import { gridClassFor, lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const SORTS = ["newest", "price_asc", "price_desc", "best"];

export default function StoreListing({
  store,
  theme,
  t,
  products = [],
  title,
  description,
  sort: sortProp,
  onSortChange,
  filters,
  busy = false,
}) {
  const cart = useCart(store.slug);
  const look = lookFor(theme);
  const controlled = typeof onSortChange === "function";
  const [localSort, setLocalSort] = useState("newest");
  const sort = controlled ? sortProp || "newest" : localSort;

  const changeSort = (value) => (controlled ? onSortChange(value) : setLocalSort(value));

  const sorted = useMemo(() => {
    if (controlled) return products;
    const list = [...products];
    if (sort === "price_asc") list.sort((a, b) => (a.price || 0) - (b.price || 0));
    else if (sort === "price_desc") list.sort((a, b) => (b.price || 0) - (a.price || 0));
    else if (sort === "best") list.sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0));
    else list.sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));
    return list;
  }, [products, sort, controlled]);

  const quickAdd = (product) => {
    if (product.has_variants) return;
    cart.add({
      product_id: product.id,
      variant_id: "",
      variant_label: "",
      name: product.name,
      image_url: product.images?.[0] || "",
      price: product.price,
      base_price: product.price,
      quantity_prices: product.quantity_prices || [],
      quantity: 1,
      stock_quantity: product.stock_quantity,
    });
    trackPixel("AddToCart", { content_ids: [product.id], value: product.price, currency: "DZD" });
    toast.success(t("added_to_cart"));
  };

  return (
    <section className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className={cn("font-display text-xl font-bold leading-tight sm:text-2xl", look.ink, look.boutique && "tracking-[0.04em]")}>
            {title}
          </h1>
          <p className={cn("mt-1 text-[12.5px]", look.muted)}>{description}</p>
        </div>

        {products.length > 1 || controlled ? (
          <label className={cn("inline-flex items-center gap-2 border border-black/10 bg-white px-2.5 py-1.5", look.chip)}>
            <SlidersHorizontal className="h-3.5 w-3.5 text-black/40" strokeWidth={1.75} />
            <span className="sr-only">{t("sort_by")}</span>
            <select
              value={sort}
              onChange={(event) => changeSort(event.target.value)}
              className="bg-transparent text-[11.5px] font-semibold text-black/70 outline-none"
            >
              {SORTS.map((value) => (
                <option key={value} value={value}>
                  {t(`sort_${value}`)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {filters ? <div className="mt-4">{filters}</div> : null}

      <div className={cn("mt-5 transition-opacity", busy && "pointer-events-none opacity-50", gridClassFor(theme))}>
        {sorted.length === 0 ? (
          <div className={cn("col-span-full border border-dashed border-black/15 bg-white/60 py-16 text-center", radiusClassFor(theme))}>
            <Package className="mx-auto h-8 w-8 text-black/25" strokeWidth={1.5} />
            <p className="mt-3 text-[13px] text-black/45">{t("no_products")}</p>
          </div>
        ) : (
          sorted.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              storeSlug={store.slug}
              theme={theme}
              layout={theme.layout}
              onAdd={quickAdd}
              t={t}
            />
          ))
        )}
      </div>
    </section>
  );
}