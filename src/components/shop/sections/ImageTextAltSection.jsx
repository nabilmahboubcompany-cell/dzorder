import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ImageTextAltSection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const rows = (v.items || []).filter((item) => item.title || item.text || item.image);
  if (!rows.length) return null;
  const look = lookFor(theme);
  const fallback = ctx.product?.images || [];

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-5 space-y-6">
        {rows.map((row, index) => {
          const image = row.image || fallback[index % Math.max(1, fallback.length)] || "";
          const flip = index % 2 === 1;
          return (
            <div key={index} className="grid items-center gap-4 sm:grid-cols-2 sm:gap-7">
              <div className={flip ? "sm:order-2" : ""}>
                {image ? (
                  <img src={image} alt={row.title || ""} loading="lazy" className={cn("h-52 w-full object-cover", radiusClassFor(theme))} />
                ) : (
                  <div className={cn("h-52 w-full", look.surface, radiusClassFor(theme))} />
                )}
              </div>
              <div className={flip ? "sm:order-1" : ""}>
                <p className={cn("text-[14px] font-semibold", look.ink)}>{row.title}</p>
                <p className={cn("mt-1.5 whitespace-pre-line text-[12.5px] leading-[1.9]", look.muted)}>{row.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}