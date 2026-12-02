import { Banknote, CheckCircle2, MessageCircle, Minus, Plus, ShoppingCart, Star, Truck } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import BundlePicker from "@/components/shop/BundlePicker";
import CrossSellBlock from "@/components/shop/CrossSellBlock";
import StockAlertForm from "@/components/shop/StockAlertForm";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ProductBuyPanel({ store, product, theme, t, ctx = {} }) {
  const look = lookFor(theme);
  const hasCart = theme?.hasCart !== false;
  const quickCheckout = theme?.quickCheckout !== false;
  const showQuantity = theme?.quantitySelector !== false;
  const {
    variants = [],
    variantId,
    setVariantId,
    variant,
    quantity = 1,
    setQuantity,
    unitPrice = 0,
    basePrice = 0,
    stock = 0,
    needsVariant = false,
    addToCart,
    scrollToOrder,
    orderNow,
    rating = 0,
    ratingCount = 0,
    crossSell = [],
  } = ctx;

  const compareAt = Number(product.compare_at_price) || 0;
  const discounted = compareAt > unitPrice;
  // منتج أوقف التاجر تتبّع مخزونه: يُباع بلا حد ولا يُعرض له رقم رصيد.
  const tracked = product.inventory_tracked !== false;
  const soldOut = tracked && !needsVariant && stock <= 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {product.category_name ? (
          <span className={cn("border border-black/10 bg-white px-2 py-0.5 text-[10px] font-semibold text-black/55", look.chip)}>
            {product.category_name}
          </span>
        ) : null}
        {ratingCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-black/55">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="num font-semibold text-black/75">{rating.toFixed(1)}</span>
            <span>({ratingCount})</span>
          </span>
        ) : null}
      </div>

      <h1
        className={cn(
          "mt-2 font-display text-2xl font-bold leading-snug sm:text-[2rem]",
          look.ink,
          look.boutique && "tracking-[0.03em]",
        )}
      >
        {product.name}
      </h1>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <p className="num font-display text-[1.8rem] font-extrabold leading-none" style={{ color: "var(--shop-primary)" }}>
          {formatMoney(unitPrice)}
        </p>
        {discounted ? (
          <>
            <span className="num text-sm text-black/35 line-through">{formatMoney(compareAt)}</span>
            <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10.5px] font-bold text-red-600">
              -{Math.round(((compareAt - unitPrice) / compareAt) * 100)}%
            </span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
              {t("you_save")} {formatMoney(compareAt - unitPrice)}
            </span>
          </>
        ) : null}
      </div>

      <p
        className={cn(
          "mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium",
          soldOut ? "text-red-600" : "text-emerald-700",
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", soldOut ? "bg-red-500" : "bg-emerald-600")} />
        {needsVariant
          ? t("choose_variant_hint")
          : !tracked
            ? t("in_stock")
            : stock > 0
            ? `${t("in_stock")} — ${stock} ${t("piece")}`
            : t("sold_out")}
            </p>

            {tracked && !needsVariant && stock > 0 && stock <= 5 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-[11.5px] font-semibold text-amber-800">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
            {t("only_left").replace("{x}", stock)}
            </p>
            ) : null}

      {product.short_description ? (
        <p className={cn("mt-3 text-[13px] leading-relaxed", look.muted)}>{product.short_description}</p>
      ) : null}

      <BundlePicker
        bundles={product.quantity_prices || []}
        quantity={quantity}
        basePrice={basePrice}
        onChange={setQuantity}
        theme={theme}
        t={t}
      />

      <div className={cn("mt-4 bg-white p-4", look.card, radiusClassFor(theme))}>
        {product.has_variants ? (
          <div className="mb-3 space-y-1.5">
            <p className={cn("text-[11.5px] font-semibold", look.ink)}>{t("choose_variant")}</p>
            <div className="flex flex-wrap gap-2">
              {variants.map((item) => {
                const variantOut = tracked && item.stock_quantity <= 0;
                const selected = variantId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={variantOut}
                    onClick={() => setVariantId?.(item.id)}
                    aria-pressed={selected}
                    className={cn(
                      "min-h-9 rounded-md border px-3 py-1.5 text-[12px] font-semibold transition-all",
                      selected
                        ? "border-transparent text-white"
                        : "border-black/15 bg-white text-black/75 hover:border-black/30",
                      variantOut && "cursor-not-allowed border-black/10 bg-black/[0.03] text-black/30 line-through hover:border-black/10",
                    )}
                    style={selected ? { backgroundColor: "var(--shop-primary)" } : undefined}
                  >
                    {[item.size, item.color].filter(Boolean).join(" / ") || "—"}
                    {!tracked ? "" : variantOut ? "" : ` (${item.stock_quantity})`}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          {showQuantity ? (
            <div className={cn("flex items-center border border-black/15 bg-white", look.chip)}>
              <button
                type="button"
                onClick={() => setQuantity?.(Math.max(1, quantity - 1))}
                className="grid h-9 w-9 place-items-center text-black/60 transition-colors hover:bg-black/[0.04] disabled:opacity-40"
                disabled={quantity <= 1}
                aria-label={t("decrease_qty")}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="num w-9 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity?.(Math.min(Math.max(1, stock), quantity + 1))}
                className="grid h-9 w-9 place-items-center text-black/60 transition-colors hover:bg-black/[0.04] disabled:opacity-40"
                disabled={quantity >= Math.max(1, stock)}
                aria-label={t("increase_qty")}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <p className={cn("num text-[12px]", look.muted)}>
              {t("choose_your_quantity")}: <span className={cn("text-[13px] font-bold", look.ink)}>{quantity}</span>
            </p>
          )}
          <p className={cn("num text-[12px]", look.muted)}>
            {t("total")}:{" "}
            <span className={cn("text-[15px] font-extrabold", look.ink)}>{formatMoney(unitPrice * quantity)}</span>
          </p>
        </div>

        {soldOut ? (
          <div className="mt-4">
            <StockAlertForm store={store} product={product} variant={variant} />
          </div>
        ) : (
          <div className="mt-4 grid gap-2">
            <Button
              type="button"
              onClick={() => (orderNow || scrollToOrder)?.()}
              className={cn("h-11 w-full text-[13.5px] font-bold text-white hover:opacity-90", look.btn)}
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              {quickCheckout ? t("order_now") : t("add_to_cart")}
            </Button>
            {hasCart && quickCheckout ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (addToCart?.()) toast.success(t("added_to_cart"));
                }}
                className={cn("h-10 w-full border-black/15 text-[12.5px] font-semibold hover:bg-black/[0.03]", look.btn)}
              >
                <ShoppingCart className="h-4 w-4" /> {t("add_to_cart")}
              </Button>
            ) : null}
          </div>
        )}

        <p className={cn("mt-2.5 text-center text-[10.5px]", look.muted)}>{t("order_secure_note")}</p>
      </div>

      {product.features?.length ? (
        <div className="mt-4">
          <p className={cn("text-[11.5px] font-semibold", look.ink)}>{t("features_title")}</p>
          <ul className={cn("mt-2 grid gap-1.5 text-[11.5px]", look.muted)}>
            {product.features.map((feature, index) => (
              <li key={`${feature}-${index}`} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--shop-primary)" }} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { icon: Truck, label: t("delivery_all_wilayas") },
          { icon: Banknote, label: t("trust_cod") },
          { icon: CheckCircle2, label: t("inspection") },
          { icon: MessageCircle, label: t("live_support") },
        ].map((item) => (
          <div
            key={item.label}
            className={cn("flex items-start gap-2 border border-black/[0.07] bg-white px-2.5 py-2 text-[10.5px] leading-snug", look.chip)}
          >
            <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--shop-primary)" }} />
            <span className={look.muted}>{item.label}</span>
          </div>
        ))}
      </div>

      <CrossSellBlock store={store} products={crossSell} theme={theme} />
    </div>
  );
}