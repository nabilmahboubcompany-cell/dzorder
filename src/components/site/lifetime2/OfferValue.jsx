import { BadgePercent, Repeat, Wallet } from "lucide-react";
import { formatPrice } from "@/lib/plans";

/** الحساب البسيط: كم تدفع مرة واحدة، وكم تدفع لو بقيت على الاشتراك الشهري. */
export default function OfferValue({ price, compareMonthly }) {
  const yearly = Number(compareMonthly) * 12;

  const cards = [
    {
      icon: Wallet,
      label: "تدفع اليوم",
      value: `${formatPrice(price)} دج`,
      note: "مرة واحدة فقط — بلا تجديد",
      tone: "text-foreground",
    },
    {
      icon: Repeat,
      label: "بدل اشتراك سنوي",
      value: `${formatPrice(yearly)} دج`,
      note: "ثمن الخطة الأكبر لمدة سنة واحدة",
      tone: "text-muted-foreground",
    },
    {
      icon: BadgePercent,
      label: "عمولة على الطلبات",
      value: "0%",
      note: "كل دينار من مبيعاتك يبقى لك",
      tone: "text-foreground",
    },
  ];

  return (
    <section className="border-b border-border bg-background py-16 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الحساب واضح</p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            ثمن سنة واحدة… ويبقى لك للأبد
          </h2>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
            لا نبيعك وعداً: نفس المنصة التي تستعملها اليوم، بنفس الميزات، لكن بلا فاتورة تأتي كل شهر.
          </p>
        </div>

        <div className="mt-8 grid gap-2.5 sm:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="rounded-lg border border-border bg-card p-5">
              <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-paper-2 text-foreground">
                <card.icon className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <p className="mt-3.5 text-[11px] text-muted-foreground">{card.label}</p>
              <p className={`num mt-1 font-display text-[24px] font-bold leading-none tracking-tight ${card.tone}`}>
                {card.value}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{card.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}