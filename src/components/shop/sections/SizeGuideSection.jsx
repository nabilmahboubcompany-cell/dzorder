import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function SizeGuideSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.size);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-4 overflow-x-auto bg-[color:var(--shop-card)]", look.card, radiusClassFor(theme))}>
        <table className="w-full min-w-[380px] text-[12px]">
          <thead>
            <tr className="border-b border-black/5">
              {["المقاس", "الصدر", "الخصر", "الأرداف"].map((label) => (
                <th key={label} className={cn("px-3 py-2.5 text-start font-medium", look.muted)}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b border-black/5 last:border-0">
                <td className={cn("num px-3 py-2 font-semibold", look.ink)}>{item.size}</td>
                <td className={cn("num px-3 py-2", look.muted)}>{item.chest}</td>
                <td className={cn("num px-3 py-2", look.muted)}>{item.waist}</td>
                <td className={cn("num px-3 py-2", look.muted)}>{item.hips}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}