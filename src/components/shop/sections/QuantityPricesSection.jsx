import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const money = (value) => `${Number(value || 0).toLocaleString("en-US")} د.ج`;

export default function QuantityPricesSection({ section, theme, ctx = {} }) {
  const v = section.values || {};
  const bundles = (ctx.product?.quantity_prices || []).filter((bundle) => Number(bundle.price) > 0);
  if (!bundles.length) return null;
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-4 overflow-hidden bg-[color:var(--shop-card)]", look.card, radiusClassFor(theme))}>
        <table className="w-full text-[12px]">
          <thead>
            <tr className="border-b border-black/5">
              <th className={cn("px-3 py-2.5 text-start font-medium", look.muted)}>الكمية</th>
              <th className={cn("px-3 py-2.5 text-start font-medium", look.muted)}>سعر الوحدة</th>
              <th className={cn("px-3 py-2.5 text-start font-medium", look.muted)}>الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            {bundles.map((bundle, index) => (
              <tr key={index} className="border-b border-black/5 last:border-0">
                <td className={cn("num px-3 py-2 font-semibold", look.ink)}>
                  {bundle.min_quantity}
                  {bundle.label ? <span className={cn("ms-1 font-normal", look.muted)}>· {bundle.label}</span> : null}
                </td>
                <td className="num px-3 py-2" style={{ color: "var(--shop-primary)" }}>
                  {money(bundle.price)}
                </td>
                <td className={cn("num px-3 py-2", look.muted)}>{money(bundle.price * bundle.min_quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}