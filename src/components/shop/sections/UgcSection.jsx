import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function UgcSection({ section, theme }) {
  const v = section.values || {};
  const images = (v.images || []).filter((item) => item.image);
  if (!images.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {images.map((item, index) => (
          <img key={index} src={item.image} alt="" loading="lazy" className="aspect-square w-full object-cover" />
        ))}
      </div>
      {v.handle ? (
        <p className={cn("mt-3 text-center text-[11.5px] font-medium", look.muted)}>@{String(v.handle).replace(/^@/, "")}</p>
      ) : null}
    </section>
  );
}