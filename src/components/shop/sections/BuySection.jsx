import { Link } from "@tanstack/react-router";
import ProductMedia from "@/components/shop/sections/ProductMedia";
import ProductBuyPanel from "@/components/shop/sections/ProductBuyPanel";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function BuySection({ section, store, theme, t, ctx = {} }) {
  const values = section.values || {};
  const { product, unitPrice = 0 } = ctx;
  if (!product) return null;

  const look = lookFor(theme);
  const compareAt = Number(product.compare_at_price) || 0;
  const discounted = compareAt > unitPrice;

  const badge = discounted ? (
    <span
      className={cn(
        "num bg-white px-2.5 py-1 text-[11px] font-extrabold text-red-600 shadow-sm",
        look.badge,
        look.card,
      )}
    >
      -{Math.round(((compareAt - unitPrice) / compareAt) * 100)}%
    </span>
  ) : null;

  return (
    <section className="pt-5 sm:pt-7">
      <nav className={cn("mb-4 flex flex-wrap items-center gap-1.5 text-[11.5px]", look.muted)}>
        <Link to="/shop/$slug" params={{ slug: store.slug }} className="hover:opacity-70">
          {store.name}
        </Link>
        <span className="opacity-40">/</span>
        {product.category_name ? (
          <>
            <span>{product.category_name}</span>
            <span className="opacity-40">/</span>
          </>
        ) : null}
        <span className="max-w-[60vw] truncate text-black/70">{product.name}</span>
      </nav>

      <div className="grid gap-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <ProductMedia
          store={store}
          product={product}
          theme={theme}
          t={t}
          badge={badge}
          showGallery={values.show_gallery !== false}
          showTrust={values.show_trust !== false}
          showShare={values.show_share !== false}
        />

        <div className="lg:sticky lg:top-20 lg:self-start">
          <ProductBuyPanel store={store} product={product} theme={theme} t={t} ctx={ctx} />
        </div>
      </div>

      {product.description ? (
        <div className={cn("mt-8 bg-white p-5", look.card, radiusClassFor(theme))}>
          <h2 className={cn("font-display text-lg font-bold", look.ink)}>{values.description_title || "وصف المنتج"}</h2>
          <p className={cn("mt-2 whitespace-pre-line text-[13px] leading-relaxed", look.muted)}>{product.description}</p>
        </div>
      ) : null}
    </section>
  );
}