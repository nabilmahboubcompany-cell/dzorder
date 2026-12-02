import { ClipboardCheck, Store, Wallet } from "lucide-react";

const STEPS = [
  {
    icon: Store,
    title: "أنشئ متجرك",
    text: "اختر قالباً، اربط رابطك، وأضف أول منتج — بلا مصمّم ولا مبرمج.",
  },
  {
    icon: ClipboardCheck,
    title: "استقبل وأكّد",
    text: "طلبات فيسبوك وإنستغرام والمتجر تصل شاشة واحدة، مع سجل مكالمات وسبب رفض.",
  },
  {
    icon: Wallet,
    title: "اشحن واعرف ربحك",
    text: "شركات التوصيل، السواق، والتسويات… وينتهي كل شهر بربح صافٍ واضح.",
  },
];

/** ثلاث خطوات فقط: ما يحتاج يعرفه البائع قبل التسجيل. */
export default function StepsBand() {
  return (
    <section id="how" className="scroll-mt-20 border-b border-border bg-paper-2 py-16 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كيفاش تخدم</p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            ثلاث خطوات من الطلب للتسليم
          </h2>
        </div>

        <div className="relative mt-9">
          <div aria-hidden="true" className="dz-flow-line absolute inset-x-8 top-[22px] hidden h-[2px] lg:block" />
          <div className="relative grid gap-3 lg:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="rounded-lg border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-background text-foreground">
                    <step.icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <span className="num font-display text-[30px] font-bold leading-none text-line-strong">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-[15.5px] font-semibold text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}