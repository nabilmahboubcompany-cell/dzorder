import { Heart, Shield, Sparkles, Star } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const ICONS = [Sparkles, Shield, Star, Heart];

export default function FeaturesIconsSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.title);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, index) => {
          const Icon = ICONS[index % ICONS.length];
          return (
            <div key={index} className={cn("bg-[color:var(--shop-card)] p-4 text-center", look.card, radiusClassFor(theme))}>
              <span
                className="mx-auto grid h-11 w-11 place-items-center rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 12%, white)", color: "var(--shop-primary)" }}
              >
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <p className={cn("mt-2.5 text-[12.5px] font-semibold", look.ink)}>{item.title}</p>
              {item.text ? <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>{item.text}</p> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}