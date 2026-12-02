import { CreditCard, Rocket, ShieldCheck, UserPlus } from "lucide-react";

const STEPS = [
  { icon: UserPlus, title: "أنشئ حسابك", text: "دقيقة واحدة، بلا بطاقة وبلا التزام." },
  { icon: CreditCard, title: "ادفع مرة واحدة", text: "بطاقة CIB/الذهبية أو تحويل CCP مع إثبات دفع." },
  { icon: Rocket, title: "اشتغل مباشرة", text: "يتفعّل المقعد مدى الحياة، بلا تاريخ انتهاء." },
];

/** كيفاش يتحوّل العرض لمقعد فعّال — ثلاث خطوات وضمانة واحدة. */
export default function OfferSteps() {
  return (
    <section className="border-b border-border bg-background py-16 lg:py-20">
      <div className="container-page grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كيفاش تحجز</p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            من الدفع… إلى مقعد دائم
          </h2>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
            بلا انتظار موافقة ولا تجربة: تختار العرض، تدفع، وتبدأ العمل على متجرك في نفس اليوم.
          </p>
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-border bg-paper-2 px-3.5 py-3 text-[12px] leading-relaxed text-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" strokeWidth={2} />
            كل تحديث نطلقه بعد اليوم يدخل في مقعدك مجاناً — بلا ترقية وبلا دفع زائد.
          </div>
        </div>

        <ol className="relative space-y-2.5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex items-start gap-3.5 rounded-lg border border-border bg-card p-4">
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-paper-2 text-foreground">
                <step.icon className="h-4 w-4" strokeWidth={1.8} />
                <span className="num absolute -end-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                  {index + 1}
                </span>
              </span>
              <div>
                <p className="font-display text-[14.5px] font-semibold text-foreground">{step.title}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}