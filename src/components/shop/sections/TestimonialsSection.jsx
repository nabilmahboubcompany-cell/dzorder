import { Quote, Star } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// آراء الزبائن: تقييمات حقيقية موافق عليها في المتجر فقط، والنجوم من تقييم
// صاحب الرأي نفسه. لا نولّد أي رأي أو اسم أو تقييم.
export default function TestimonialsSection({ section, testimonials = [], theme, t }) {
  const values = section.values;
  const look = lookFor(theme);

  const items = testimonials.filter((item) => item.comment).slice(0, values.limit || 6);
  if (!items.length) return null;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading
        title={values.title || t("customer_voices")}
        description={values.subtitle}
        theme={theme}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <figure
            key={item.id}
            className={cn("flex h-full flex-col bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={cn("h-3.5 w-3.5", index < item.rating ? "fill-amber-400 text-amber-400" : "text-black/15")}
                    strokeWidth={1.5}
                  />
                ))}
              </div>
              <Quote className={cn("h-4 w-4 opacity-25", look.muted)} strokeWidth={1.75} />
            </div>
            <blockquote className={cn("mt-3 flex-1 text-[12.5px] leading-[1.9]", look.ink)}>{item.comment}</blockquote>
            <figcaption className={cn("mt-3 text-[11px] font-semibold", look.muted)}>
              {item.customer_name}
              {item.product_name ? <span className="font-normal opacity-70"> · {item.product_name}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}