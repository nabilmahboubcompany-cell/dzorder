import { Link } from "@tanstack/react-router";
import { Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/constants";
import { Image } from "@/components/ui/image";
import { storeT } from "@/lib/storefront-i18n";
import { lookFor, mediaRadiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// بيع متقاطع: منتجات يقترحها التاجر مع هذا المنتج (وتظهر بعد الإضافة للسلة).
export default function CrossSellBlock({ store, products = [], theme }) {
  const t = storeT(store);
  const look = lookFor(theme);
  const cart = useCart(store?.slug || "");
  if (!products.length) return null;

  const add = (item) => {
    const tracked = item.inventory_tracked !== false;
    cart.add({
      product_id: item.id,
      variant_id: "",
      name: item.name,
      image_url: item.images?.[0] || "",
      price: item.price,
      base_price: item.price,
      quantity_prices: item.quantity_prices || [],
      quantity: 1,
      stock_quantity: tracked ? item.stock_quantity : 999,
    });
    toast.success(t("added_to_cart"));
  };

  return (
    <section className="mt-5">
      <p className={cn("text-[12px] font-bold", look.ink)}>يُشترى معه عادة</p>
      <div className="mt-2 space-y-1.5">
        {products.slice(0, 4).map((item) => (
          <div key={item.id} className="flex items-center gap-2.5 rounded-xl border border-black/[0.07] bg-white p-2">
            <Link
              to="/shop/$slug/$productSlug"
              params={{ slug: store.slug, productSlug: item.slug }}
              className="h-11 w-11 shrink-0 overflow-hidden bg-black/[0.04]"
            >
              {item.images?.[0] ? (
                <Image src={item.images[0]} alt={item.name} className={cn("h-full w-full object-cover", mediaRadiusClassFor(theme))} />
              ) : null}
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to="/shop/$slug/$productSlug"
                params={{ slug: store.slug, productSlug: item.slug }}
                className={cn("line-clamp-1 text-[11.5px] font-semibold", look.ink)}
              >
                {item.name}
              </Link>
              <p className="num text-[11px]" style={{ color: "var(--shop-primary)" }}>
                {formatMoney(item.price)}
              </p>
            </div>
            {item.has_variants ? (
              <Link
                to="/shop/$slug/$productSlug"
                params={{ slug: store.slug, productSlug: item.slug }}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-black/15 text-black/60 hover:bg-black/[0.03]"
                aria-label={item.name}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => add(item)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white"
                style={{ backgroundColor: "var(--shop-primary)" }}
                aria-label={`${t("add_to_cart")} — ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}