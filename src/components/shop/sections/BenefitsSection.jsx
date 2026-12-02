import { Check } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function BenefitsSection({ section, theme }) {
  const values = section.values;
  const look = lookFor(theme);
  const items = values.items || [];

  if (!items.length) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={values.title} description={values.subtitle} theme={theme} />
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, index) => (
          <div key={`${item.title}-${index}`} className={cn("bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}>
            <span
              className="grid h-9 w-9 place-items-center rounded-full"
              style={{
                backgroundColor: "color-mix(in srgb, var(--shop-primary) 12%, white)",
                color: "var(--shop-primary)",
              }}
            >
              <Check className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <p className={cn("mt-2.5 text-[13px] font-semibold", look.ink)}>{item.title}</p>
            <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}