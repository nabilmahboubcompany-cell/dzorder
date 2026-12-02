import { ChevronDown } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function FaqSection({ section, theme }) {
  const values = section.values;
  const look = lookFor(theme);
  const items = (values.items || []).filter((item) => item.question);

  if (!items.length) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={values.title} theme={theme} />
      <div className="mt-4 space-y-2">
        {items.map((item, index) => (
          <details
            key={`${item.question}-${index}`}
            className={cn("group bg-[color:var(--shop-card)] p-4 [&_summary::-webkit-details-marker]:hidden", look.card, radiusClassFor(theme))}
          >
            <summary className="flex cursor-pointer items-center justify-between gap-3">
              <span className={cn("text-[13px] font-semibold", look.ink)}>{item.question}</span>
              <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform group-open:rotate-180", look.muted)} />
            </summary>
            <p className={cn("mt-2 text-[12px] leading-relaxed", look.muted)}>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}