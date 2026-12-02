import { toast } from "sonner";
import ProductCard from "@/components/shop/ProductCard";
import SectionHeading from "@/components/shop/SectionHeading";
import { useCart } from "@/lib/cart";
import { trackPixel } from "@/lib/pixels";
import { gridClassFor, lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// منتجات مشابهة: تأتي جاهزة من الخادم (نفس القسم أولاً ثم بقية المتجر)،
// وكلها منتجات حقيقية من نفس المتجر — لا يظهر القسم إن لم توجد.
export default function RelatedProducts({ store, theme, t, products = [] }) {
  const cart = useCart(store.slug);
  const look = lookFor(theme);

  if (!products.length) return null;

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
    <section className={cn("container-page", look.section)}>
      <SectionHeading title={t("related_products")} theme={theme} />
      <div className={cn("mt-5", gridClassFor(theme))}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            storeSlug={store.slug}
            theme={theme}
            layout={theme.layout}
            onAdd={quickAdd}
            t={t}
          />
        ))}
      </div>
    </section>
  );
}