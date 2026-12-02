import { Check, X } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function CompareSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.feature);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-5 overflow-hidden bg-[color:var(--shop-card)]", look.card, radiusClassFor(theme))}>
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="border-b border-black/5 text-start">
              <th className="px-3 py-2.5 text-start font-medium text-black/50" />
              <th className="px-3 py-2.5 text-center font-semibold" style={{ color: "var(--shop-primary)" }}>
                {v.us_label || "منتجنا"}
              </th>
              <th className="px-3 py-2.5 text-center font-medium text-black/45">{v.them_label || "البدائل"}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b border-black/5 last:border-0">
                <td className={cn("px-3 py-2.5 font-medium", look.ink)}>{item.feature}</td>
                <td className="px-3 py-2.5 text-center">
                  <span className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--shop-primary)" }}>
                    <Check className="h-3.5 w-3.5" /> {item.us}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-center text-black/45">
                  <span className="inline-flex items-center gap-1">
                    <X className="h-3.5 w-3.5" /> {item.them}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}