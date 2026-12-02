import { Check } from "lucide-react";
import { formatPrice } from "@/lib/plans";

const unlimited = [
  "طلبيات بلا حد — كل شهر، للأبد",
  "أعضاء فريق بلا حد + أدوار وصلاحيات",
  "متاجر بلا حد تحت نفس الحساب",
  "أصناف وصفحات هبوط وكوبونات بلا حد",
  "مخزون كامل: حركات، جرد، تنبيهات، باركود، نقطة بيع",
  "مالية كاملة: محافظ، مصاريف، محاكي ربح، تسويات السواق",
  "كل شركات التوصيل والتكاملات",
  "تحديثات المنصة مجاناً + دعم أولوية",
];

export default function ValueStack({ price }) {
  return (
    <section id="what" className="scroll-mt-20 border-t border-border bg-card py-16 lg:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-start lg:gap-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">واش راك تاخذ</p>
          <h2 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.8rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            كل المنصة، بلا سقف على أي شيء
          </h2>
          <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-muted-foreground">
            ماشي «خطة اقتصادية». نفس ميزات أعلى خطة، بلا حدود على الطلبات ولا على الفريق — والفرق الوحيد أنك تدفع
            مرة واحدة.
          </p>

          <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
            {unlimited.map((item) => (
              <li key={item} className="flex items-start gap-2 rounded-lg border border-border bg-paper px-3.5 py-2.5">
                <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                <span className="text-[12.5px] leading-snug text-foreground">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border bg-paper-2 p-5 lg:sticky lg:top-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">الحساب بسيط</p>

          <dl className="mt-4 space-y-3 text-[12.5px]">
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <dt className="text-muted-foreground">Starter شهرياً</dt>
              <dd className="num font-semibold text-foreground">{formatPrice(1900)} دج</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <dt className="text-muted-foreground">Starter في السنة</dt>
              <dd className="num font-semibold text-foreground">{formatPrice(1900 * 12)} دج</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <dt className="text-muted-foreground">Advanced في السنة</dt>
              <dd className="num font-semibold text-foreground">{formatPrice(9900 * 12)} دج</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-foreground">مدى الحياة</dt>
              <dd className="num font-display text-[22px] font-bold text-primary">{formatPrice(price)} دج</dd>
            </div>
          </dl>

          <div className="mt-4 rounded-lg border border-primary/20 bg-accent px-3.5 py-3 text-[12px] leading-relaxed text-accent-foreground">
            بسعر {formatPrice(price)} دج، سدّدت ثمن شهرين تقريباً من Starter — والباقي ربح صافي، سنة بعد سنة.
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
            الأسعار بالدينار الجزائري. لا رسوم تفعيل، ولا عمولة على الطلبات في أي خطة.
          </p>
        </div>
      </div>
    </section>
  );
}