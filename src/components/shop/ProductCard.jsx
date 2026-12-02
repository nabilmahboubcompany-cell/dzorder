import { Link } from "@tanstack/react-router";
import { Package, ShoppingCart, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { formatMoney } from "@/lib/constants";
import { storeT } from "@/lib/storefront-i18n";
import { imageAspectClassFor, lookFor, mediaRadiusClassFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ProductCard({ product, storeSlug, theme, layout, onAdd, t, interactive = true }) {
  const tr = t || storeT({});
  const look = lookFor(theme);
  const radius = radiusClassFor(theme);
  const soldOut = product.inventory_tracked !== false && !product.has_variants && product.stock_quantity <= 0;
  const compareAt = Number(product.compare_at_price) || 0;
  const discounted = compareAt > product.price;
  const discountPercent = discounted ? Math.round(((compareAt - product.price) / compareAt) * 100) : 0;
  const productHref = { to: "/shop/$slug/$productSlug", params: { slug: storeSlug || "", productSlug: product.slug || "" } };

  const Shell = ({ className, children }) =>
    interactive ? (
      <Link to={productHref.to} params={productHref.params} className={className}>
        {children}
      </Link>
    ) : (
      <div className={className}>{children}</div>
    );

  const Media = ({ className, fit }) => (
    <div className={cn("overflow-hidden bg-black/[0.04]", className)}>
      {product.images?.[0] ? (
        <Image
          src={product.images[0]}
          alt={product.name}
          className={cn(
            "h-full w-full transition-transform duration-700 group-hover:scale-[1.05]",
            fit === "contain" ? "object-contain p-2.5" : "object-cover",
          )}
        />
      ) : (
        <div className="grid h-full place-items-center text-black/20">
          <Package className="h-8 w-8" strokeWidth={1.4} />
        </div>
      )}
    </div>
  );

  const Badges = ({ absolute }) => (
    <>
      {discounted ? (
        <span
          className={cn(
            "num bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold text-red-600 shadow-sm backdrop-blur",
            look.badge,
            absolute && "absolute start-2 top-2 z-10",
          )}
        >
          -{discountPercent}%
        </span>
      ) : null}
      {soldOut ? (
        <span
          className={cn(
            "bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white",
            look.badge,
            absolute && "absolute end-2 top-2 z-10",
          )}
        >
          {tr("sold_out")}
        </span>
      ) : null}
    </>
  );

  // أعلى نسبة توفير من باندلز التاجر — تُعرض كإغراء على البطاقة.
  const bundleSaving = (product.quantity_prices || []).reduce((best, tier) => {
    const price = Number(tier?.price) || 0;
    if (!price || price >= product.price) return best;
    return Math.max(best, Math.round((1 - price / product.price) * 100));
  }, 0);

  const Price = ({ large }) => (
    <div className="flex flex-wrap items-baseline gap-1.5">
      <p
        className={cn("num font-extrabold leading-none", large ? "text-[17px]" : "text-[14px]")}
        style={{ color: "var(--shop-primary)" }}
      >
        {formatMoney(product.price)}
      </p>
      {discounted ? (
        <span className="num text-[10.5px] text-black/35 line-through">{formatMoney(compareAt)}</span>
      ) : null}
      {bundleSaving > 0 ? (
        <span className="rounded bg-emerald-50 px-1 py-0.5 text-[9.5px] font-bold text-emerald-700">
          {tr("bundle_save")} {bundleSaving}%
        </span>
      ) : null}
    </div>
  );

  const AddButton = ({ compact }) => {
    const className = cn(
      "flex items-center justify-center gap-1.5 font-bold text-white transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:bg-black/20",
      look.btn,
      compact ? "px-3.5 py-2 text-[11.5px]" : "w-full py-2.5 text-[12px]",
    );
    const label = soldOut ? tr("sold_out") : product.has_variants ? tr("choose_options") : tr("add_to_cart");
    const style = soldOut ? undefined : { backgroundColor: "var(--shop-primary)" };

    if (theme?.checkout === "direct" && !soldOut && interactive) {
      return (
        <Link to={productHref.to} params={productHref.params} className={className} style={style}>
          {tr("order_now")}
        </Link>
      );
    }

    if (product.has_variants && !soldOut && interactive) {
      return (
        <Link to={productHref.to} params={productHref.params} className={className} style={style}>
          <ShoppingCart className="h-3.5 w-3.5" />
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onAdd?.(product);
        }}
        disabled={soldOut}
        className={className}
        style={style}
      >
        <ShoppingCart className="h-3.5 w-3.5" />
        {label}
      </button>
    );
  };

  if (layout === "list") {
    return (
      <div className={cn("group flex items-stretch gap-3 bg-[color:var(--shop-card)] p-2.5", look.card, radius, look.cardHover)}>
        <Shell className="relative w-24 shrink-0">
          <Media className={cn("h-24 w-24", mediaRadiusClassFor(theme))} fit={look.wocart ? "contain" : "cover"} />
          <Badges absolute />
        </Shell>
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div>
            <Shell className="block">
              <p className={cn("line-clamp-2 text-[13px] font-semibold leading-snug", look.ink, look.boutique && "font-display")}>
                {product.name}
              </p>
            </Shell>
            <p className={cn("mt-0.5 truncate text-[11px]", look.muted)}>
              {product.short_description || product.category_name || "—"}
            </p>
            {product.rating_count > 0 ? (
              <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-black/45">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="num font-semibold text-black/65">{Number(product.rating_average).toFixed(1)}</span>
                <span>({product.rating_count})</span>
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-2">
            <Price />
            <div className="w-28">
              <AddButton compact />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (layout === "showcase") {
    return (
      <div className={cn("group overflow-hidden bg-[color:var(--shop-card)]", look.card, radius, look.cardHover)}>
        <Shell className="relative block">
          <Media
            className={imageAspectClassFor(theme, look.boutique ? "aspect-[4/5]" : "aspect-[16/11]")}
            fit={look.wocart ? "contain" : "cover"}
          />
          <Badges absolute />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4">
            <p className={cn("line-clamp-1 text-[15px] font-bold text-white", look.boutique && "font-display tracking-wide")}>
              {product.name}
            </p>
            <p className="num mt-0.5 text-[13px] font-semibold text-white/90">{formatMoney(product.price)}</p>
          </div>
        </Shell>
        <div className="flex items-center justify-between gap-2 p-3">
          <span className={cn("text-[10.5px]", look.muted)}>
            {soldOut ? tr("sold_out") : product.has_variants ? tr("options") : tr("available")}
          </span>
          <div className="w-32">
            <AddButton compact />
          </div>
        </div>
      </div>
    );
  }

  if (theme?.card === "overlay") {
    return (
      <div className={cn("group overflow-hidden bg-[color:var(--shop-card)]", look.card, radius, look.cardHover)}>
        <Shell className="relative block">
          <Media className={imageAspectClassFor(theme, "aspect-[4/5]")} />
          <Badges absolute />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3">
            <p className="line-clamp-2 text-[13px] font-bold leading-snug text-white">{product.name}</p>
            <p className="num mt-0.5 text-[12px] text-white/90">{formatMoney(product.price)}</p>
          </div>
        </Shell>
        <div className="p-2.5">
          <AddButton />
        </div>
      </div>
    );
  }

  if (theme?.card === "carton" || theme?.card === "stamp") {
    const stamped = theme?.card === "stamp";
    return (
      <div
        className={cn(
          "group flex flex-col overflow-hidden bg-[color:var(--shop-card)]",
          stamped ? "border border-[#111318]" : "border border-[#dfe2e6]",
          radius,
        )}
      >
        <Shell className="block">
          <div className="relative">
            <Media className="aspect-square bg-[#f1f2f4]" fit="contain" />
            {discounted ? (
              <span
                className={cn(
                  "num absolute start-2 top-2 border bg-white px-1.5 py-0.5 text-[10px] font-bold",
                  stamped ? "border-[#b42318] text-[#b42318]" : "border-[#111318] text-[#111318]",
                )}
              >
                -{discountPercent}%
              </span>
            ) : null}
            {soldOut ? (
              <span className="absolute end-2 top-2 border border-[#474d57] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#474d57]">
                {tr("sold_out")}
              </span>
            ) : null}
          </div>
        </Shell>
        <div className={cn("flex flex-1 flex-col gap-1.5 p-3", stamped && "border-t-[3px] border-[#111318]")}>
          <Shell className="block">
            <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[#111318]">{product.name}</p>
          </Shell>
          <p className="truncate text-[11px] text-[#5f656f]">{product.short_description || product.category_name || "—"}</p>
          <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
            <Price />
            <span className="text-[10px] font-semibold text-[#5f656f]">
              {soldOut ? tr("sold_out") : product.has_variants ? tr("options") : tr("in_stock")}
            </span>
          </div>
          <div className="pt-1">
            <AddButton />
          </div>
        </div>
      </div>
    );
  }

  if (theme?.card === "editorial") {
    return (
      <div className="group flex flex-col">
        <Shell className="relative block">
          <Media className={cn(imageAspectClassFor(theme, "aspect-[3/4]"), "bg-black/[0.04]")} />
          <Badges absolute />
        </Shell>
        <div className="flex flex-1 flex-col px-0.5 pt-3">
          {product.category_name ? (
            <p className="mb-1 line-clamp-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-black/35">
              {product.category_name}
            </p>
          ) : null}
          <Shell className="block">
            <p className="line-clamp-2 font-display text-[13.5px] font-semibold leading-snug text-[#1C1B19]">
              {product.name}
            </p>
          </Shell>
          <div className="mt-2.5 flex items-end justify-between gap-2 border-t border-black/10 pt-2">
            <Price />
            <span className="text-[10px] text-black/40">
              {soldOut ? tr("sold_out") : product.has_variants ? tr("options") : tr("in_stock")}
            </span>
          </div>
          <div className="mt-2">
            <AddButton />
          </div>
        </div>
      </div>
    );
  }

  if (theme?.card === "tile") {
    return (
      <div className={cn("group flex flex-col overflow-hidden bg-[color:var(--shop-card)]", look.card, radius, look.cardHover)}>
        <Shell className="relative block p-2">
          <Media className="aspect-square rounded-lg bg-[#f4f5f3]" />
          <Badges absolute />
        </Shell>
        <div className="flex flex-1 flex-col items-center gap-1 px-3 pb-3 text-center">
          <Shell className="block">
            <p className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-[#111318]">{product.name}</p>
          </Shell>
          <Price />
          <div className="mt-1.5 w-full">
            <AddButton compact />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("group flex flex-col overflow-hidden bg-[color:var(--shop-card)]", look.card, radius, look.cardHover)}>
      <Shell className="relative block">
        <Media className={imageAspectClassFor(theme, look.boutique ? "aspect-[3/4]" : "aspect-square")} />
        <Badges absolute />
      </Shell>
      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        {product.category_name ? (
          <p className={cn("mb-1 line-clamp-1 text-[9.5px] font-semibold uppercase tracking-[0.18em]", look.muted)}>
            {product.category_name}
          </p>
        ) : null}
        <Shell className="block">
          <p className={cn("line-clamp-2 text-[13.5px] font-semibold leading-[1.45]", look.ink, look.boutique && "font-display tracking-wide")}>
            {product.name}
          </p>
        </Shell>
        {product.rating_count > 0 ? (
          <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-black/45">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span className="num font-semibold text-black/65">{Number(product.rating_average).toFixed(1)}</span>
            <span>({product.rating_count})</span>
          </span>
        ) : null}
        <div className="mt-auto pt-2">
          <Price />
        </div>
        <div className="mt-2.5">
          <AddButton />
        </div>
      </div>
    </div>
  );
}