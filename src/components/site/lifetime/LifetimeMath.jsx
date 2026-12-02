import { CalendarDays, Infinity as InfinityIcon, TrendingDown } from "lucide-react";
import { formatPrice } from "@/lib/plans";

export default function LifetimeMath({ price }) {
  const daily = Math.round(price / 365);
  const advancedMonthly = 9900;
  const daysToBreakEven = Math.max(1, Math.round((price / advancedMonthly) * 30));

  const cards = [
    {
      icon: CalendarDays,
      value: `${formatPrice(daily)} دج`,
      label: "ثمن المقعد في اليوم",
      hint: `موزّعاً على سنة كاملة — ${formatPrice(price)} دج ÷ 365 يوماً.`,
    },
    {
      icon: TrendingDown,
      value: `${daysToBreakEven} يوماً`,
      label: "ويسترجع ثمنه",
      hint: "مقارنةً بخطة Advanced الشهرية: بعدها كل شهر بلا فاتورة.",
    },
    {
      icon: InfinityIcon,
      value: "0 دج",
      label: "بعد السنة الأولى",
      hint: "ما كاينش تجديد، ما كاينش رفع سعر، ما كاينش تاريخ انتهاء.",
    },
  ];

  return (
    <section className="border-t border-border py-14 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الحساب بالورقة والقلم</p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.8vw,2.7rem)] font-bold leading-[1.16] tracking-tight text-foreground">
            قداش يكلفك فعلاً؟
          </h2>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="dz-panel-3d rounded-xl border border-border bg-card p-5">
              <card.icon className="h-4 w-4 text-primary" strokeWidth={1.9} />
              <p className="num mt-4 font-display text-[clamp(1.6rem,4vw,2.1rem)] font-bold leading-none tracking-tight text-foreground">
                {card.value}
              </p>
              <p className="mt-2 text-[12.5px] font-semibold text-foreground">{card.label}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{card.hint}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          الحساب مبني على سعر المقعد الحالي وأسعار الخطط المنشورة، بلا رسوم تفعيل ولا عمولة على الطلبات.
        </p>
      </div>
    </section>
  );
}