import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function BentoSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.title || item.text || item.image);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-5 grid auto-rows-[150px] grid-cols-2 gap-2.5 lg:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={index}
            className={cn(
              "relative flex flex-col justify-end overflow-hidden bg-[color:var(--shop-card)] p-3.5",
              look.card,
              radiusClassFor(theme),
              index === 0 ? "col-span-2 row-span-2" : "",
            )}
          >
            {item.image ? (
              <>
                <img src={item.image} alt={item.title || ""} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              </>
            ) : null}
            <div className="relative">
              <p className={cn("text-[13px] font-semibold", item.image ? "text-white" : look.ink)}>{item.title}</p>
              {item.text ? (
                <p className={cn("mt-1 text-[11.5px] leading-relaxed", item.image ? "text-white/80" : look.muted)}>{item.text}</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}