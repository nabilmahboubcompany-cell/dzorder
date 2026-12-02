import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function BeforeAfterSection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const fallback = ctx.product?.images || [];
  const before = v.before || fallback[0] || "";
  const after = v.after || fallback[1] || "";
  if (!before && !after) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[
          { image: before, label: v.before_label || "قبل" },
          { image: after, label: v.after_label || "بعد" },
        ].map((item, index) => (
          <figure key={index} className="relative overflow-hidden">
            {item.image ? (
              <img src={item.image} alt={item.label} loading="lazy" className={cn("h-56 w-full object-cover", radiusClassFor(theme))} />
            ) : (
              <div className={cn("h-56 w-full", look.surface, radiusClassFor(theme))} />
            )}
            <figcaption className="absolute start-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white">
              {item.label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}