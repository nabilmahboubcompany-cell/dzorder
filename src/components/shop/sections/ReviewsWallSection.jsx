import { Quote, Star } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ReviewsWallSection({ section, testimonials = [], theme }) {
  const v = section.values || {};
  const items = testimonials.filter((item) => item.comment).slice(0, v.limit || 9);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-5 columns-1 gap-2.5 sm:columns-2 lg:columns-3">
        {items.map((item) => (
          <figure
            key={item.id}
            className={cn("mb-2.5 break-inside-avoid bg-[color:var(--shop-card)] p-3.5", look.card, radiusClassFor(theme))}
          >
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  className={cn("h-3 w-3", index < item.rating ? "fill-amber-400 text-amber-400" : "text-black/15")}
                  strokeWidth={1.5}
                />
              ))}
              <Quote className={cn("ms-auto h-3.5 w-3.5 opacity-25", look.muted)} strokeWidth={1.75} />
            </div>
            <blockquote className={cn("mt-2 text-[12px] leading-[1.85]", look.ink)}>{item.comment}</blockquote>
            <figcaption className={cn("mt-2 text-[10.5px] font-semibold", look.muted)}>{item.customer_name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}