import { Star } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function TestimonialCarouselSection({ section, testimonials = [], theme }) {
  const v = section.values || {};
  const items = testimonials.filter((item) => item.comment).slice(0, v.limit || 6);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none]">
        {items.map((item) => (
          <figure
            key={item.id}
            className={cn("w-[260px] shrink-0 snap-start bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}
          >
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  className={cn("h-3 w-3", index < item.rating ? "fill-amber-400 text-amber-400" : "text-black/15")}
                  strokeWidth={1.5}
                />
              ))}
            </div>
            <blockquote className={cn("mt-2.5 text-[12px] leading-[1.9]", look.ink)}>{item.comment}</blockquote>
            <figcaption className={cn("mt-2.5 text-[10.5px] font-semibold", look.muted)}>{item.customer_name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}