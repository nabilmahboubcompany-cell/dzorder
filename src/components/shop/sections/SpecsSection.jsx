import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function SpecsSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.label || item.value);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <dl className={cn("mt-4 overflow-hidden bg-[color:var(--shop-card)]", look.card, radiusClassFor(theme))}>
        {items.map((item, index) => (
          <div key={index} className="flex items-start justify-between gap-4 border-b border-black/5 px-3.5 py-2.5 last:border-0">
            <dt className={cn("text-[12px] font-medium", look.muted)}>{item.label}</dt>
            <dd className={cn("text-end text-[12px] font-semibold", look.ink)}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}