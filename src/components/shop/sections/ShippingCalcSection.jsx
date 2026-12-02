import { useState } from "react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const money = (value) => `${Number(value || 0).toLocaleString("en-US")} د.ج`;

export default function ShippingCalcSection({ section, store = {}, theme, ctx = {} }) {
  const v = section.values || {};
  const [quantity, setQuantity] = useState(1);
  const look = lookFor(theme);

  const unitPrice = Number(ctx.product?.price ?? 0);
  const fee = Number(store.default_delivery_fee ?? 500);
  const freeAbove = Number(store.free_delivery_threshold ?? 0);
  const subtotal = unitPrice * Math.max(1, quantity || 1);
  const delivery = freeAbove > 0 && subtotal >= freeAbove ? 0 : fee;

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-4 space-y-3 bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}>
        <label className={cn("block text-[11.5px] font-medium", look.muted)}>
          الكمية
          <input
            type="number"
            min={1}
            max={20}
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value) || 1)}
            className="num mt-1 h-9 w-24 rounded-md border border-black/10 bg-white px-2 text-[12.5px]"
          />
        </label>
        <div className="space-y-1 border-t border-black/5 pt-2 text-[12px]">
          <div className={cn("flex justify-between", look.muted)}>
            <span>المنتجات</span>
            <span className="num">{money(subtotal)}</span>
          </div>
          <div className={cn("flex justify-between", look.muted)}>
            <span>التوصيل</span>
            <span className="num">{delivery === 0 ? "مجاني" : money(delivery)}</span>
          </div>
          <div className={cn("flex justify-between pt-1 text-[13px] font-bold", look.ink)}>
            <span>الإجمالي التقديري</span>
            <span className="num">{money(subtotal + delivery)}</span>
          </div>
        </div>
        {v.note ? <p className={cn("text-[10.5px]", look.muted)}>{v.note}</p> : null}
      </div>
    </section>
  );
}