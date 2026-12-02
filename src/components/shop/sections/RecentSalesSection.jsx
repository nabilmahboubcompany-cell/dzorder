import { ShoppingBag } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { Image } from "@/components/ui/image";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import { cn } from "@/lib/utils";

export default function RecentSalesSection({ section, store, products = [], theme }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const t = storeT(store);
  const limit = Math.min(6, Math.max(2, Number(values.limit) || 3));
  const list = products.slice(0, limit);

  if (!list.length) return null;

  return (
    <section className={look.section}>
      <SectionHeading title={values.title || "طلبات وصلت هذا الأسبوع"} description={values.note} theme={theme} />
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {list.map((product) => (
          <div
            key={product.id}
            className={cn("flex items-center gap-2.5 border border-black/[0.07] bg-white p-2.5", radiusClassFor(theme))}
          >
            <div className={cn("h-11 w-11 shrink-0 overflow-hidden bg-black/[0.04]", radiusClassFor(theme))}>
              {product.images?.[0] ? (
                <Image src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-black/25">
                  <ShoppingBag className="h-4 w-4" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className={cn("truncate text-[11.5px] font-semibold", look.ink)}>{product.name}</p>
              <p className={cn("truncate text-[10.5px]", look.muted)}>{t("added_to_cart")}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}