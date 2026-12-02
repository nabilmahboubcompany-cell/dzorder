import SectionHeading from "@/components/shop/SectionHeading";
import { Image } from "@/components/ui/image";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function StorySection({ section, theme }) {
  const values = section.values || {};
  const items = (values.items || []).filter((item) => item.title || item.text || item.image);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={look.section}>
      <SectionHeading title={values.title || "قصتنا"} description={values.subtitle} theme={theme} />
      <ol className="mt-6 space-y-4 border-s border-black/10 ps-5">
        {items.map((item, index) => (
          <li key={index} className="relative">
            <span
              className="absolute -start-[26px] top-1 grid h-3 w-3 place-items-center rounded-full ring-4"
              style={{ backgroundColor: "var(--shop-primary)", boxShadow: "0 0 0 4px var(--shop-bg)" }}
            />
            <div className="flex flex-wrap items-start gap-3">
              {item.image ? (
                <div className={cn("h-16 w-16 shrink-0 overflow-hidden", radiusClassFor(theme))}>
                  <Image src={item.image} alt={item.title || ""} className="h-full w-full object-cover" />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <p className={cn("text-[13px] font-semibold", look.ink)}>{item.title}</p>
                {item.text ? <p className={cn("mt-1 text-[12px] leading-[1.8]", look.muted)}>{item.text}</p> : null}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}