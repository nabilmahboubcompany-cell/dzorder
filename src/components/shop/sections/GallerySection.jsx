import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function GallerySection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const fromProduct = (ctx.product?.images || []).map((image) => ({ image }));
  const items = (v.images || []).filter((item) => item.image);
  const images = items.length ? items : fromProduct;
  if (!images.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-4 columns-2 gap-2 sm:columns-3">
        {images.map((item, index) => (
          <img
            key={index}
            src={item.image}
            alt=""
            loading="lazy"
            className={cn("mb-2 w-full break-inside-avoid object-cover", radiusClassFor(theme), look.card)}
          />
        ))}
      </div>
    </section>
  );
}