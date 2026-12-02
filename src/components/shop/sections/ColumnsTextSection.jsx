import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function ColumnsTextSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.title || item.text);
  if (!items.length) return null;
  const look = lookFor(theme);
  const columns = v.columns === "2" ? "sm:grid-cols-2" : "sm:grid-cols-3";

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-5 grid gap-5", columns)}>
        {items.map((item, index) => (
          <div key={index}>
            <p className={cn("text-[12.5px] font-semibold", look.ink)}>{item.title}</p>
            {item.text ? (
              <p className={cn("mt-1.5 whitespace-pre-line text-[12px] leading-[1.9]", look.muted)}>{item.text}</p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}