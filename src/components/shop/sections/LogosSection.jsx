import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function LogosSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.text || item.image);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      {v.title ? <SectionHeading title={v.title} theme={theme} className="mb-4" /> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={index}
            className={cn(
              "grid h-16 place-items-center rounded-md border border-black/5 bg-[color:var(--shop-card)] px-3",
              v.grayscale && "opacity-70 grayscale",
            )}
          >
            {item.image ? (
              <img src={item.image} alt={item.text || ""} loading="lazy" className="max-h-9 w-auto object-contain" />
            ) : (
              <span className={cn("text-[12.5px] font-semibold", look.ink)}>{item.text}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}