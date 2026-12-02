import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function StatsSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.value);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <div className={cn("grid grid-cols-2 gap-2.5 bg-[color:var(--shop-card)] p-4 sm:grid-cols-4", look.card, radiusClassFor(theme))}>
        {items.map((item, index) => (
          <div key={index} className="text-center">
            <p className="num text-2xl font-extrabold" style={{ color: "var(--shop-primary)" }}>
              {item.value}
            </p>
            <p className={cn("mt-1 text-[11.5px]", look.muted)}>{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}