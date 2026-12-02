import { useState } from "react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function TabsSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.label);
  const [active, setActive] = useState(0);
  if (!items.length) return null;
  const look = lookFor(theme);
  const current = items[Math.min(active, items.length - 1)];

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-4 bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}>
        <div className="flex flex-wrap gap-1.5 border-b border-black/5 pb-2">
          {items.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setActive(index)}
              className={cn(
                "rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                index === active ? "text-white" : "text-black/50 hover:text-black/80",
              )}
              style={index === active ? { backgroundColor: "var(--shop-primary)" } : undefined}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className={cn("mt-3 whitespace-pre-line text-[12.5px] leading-[1.9]", look.muted)}>{current.body}</p>
      </div>
    </section>
  );
}