import { Link } from "@tanstack/react-router";
import { ArrowLeft, BadgePercent, Headphones, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import HeroConsole from "@/components/site/home2/HeroConsole";

const TRUST = [
  { icon: BadgePercent, label: "0% عمولة على الطلبات" },
  { icon: MapPin, label: "تغطية 58 ولاية" },
  { icon: Headphones, label: "دعم بالعربية" },
  { icon: ShieldCheck, label: "بياناتك تُصدّرها وقتما تريد" },
];

const TICKER = [
  "الطلبات والتأكيد",
  "المتجر وصفحات الهبوط",
  "المخزون ونقطة البيع",
  "التوصيل والتتبّع",
  "السواق والتسويات",
  "المالية والربح الحقيقي",
  "التسويق والنمو",
  "الفريق والصلاحيات",
];

/** الهيرو الرئيسي: رسالة واحدة واضحة، وواجهة المنصة هي البطل. */
export default function HomeHeroPro({ trialDays = 7 }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="dz-hero-grid absolute inset-0" />
        <div className="dz-aurora dz-drift absolute -top-40 end-[-10%] h-[520px] w-[520px] rounded-full blur-[120px]" />
        <div className="dz-drift-slow absolute bottom-[-12%] start-[-12%] h-[420px] w-[420px] rounded-full bg-white/[0.05] blur-[110px]" />
      </div>

      <div className="container-page relative grid items-center gap-12 pb-10 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-14 lg:pt-20">
        <div className="text-center lg:text-start">
          <span
            className="dz-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold text-white/85"
            style={{ animationDelay: "40ms" }}
          >
            <Sparkles className="h-3.5 w-3.5 text-success-400" strokeWidth={2} />
            منصة البائع الجزائري — من فيسبوك إلى التسليم
          </span>

          <h1
            className="dz-rise mt-5 font-display text-[clamp(2.15rem,5.6vw,4rem)] font-bold leading-[1.08] tracking-tight"
            style={{ animationDelay: "110ms" }}
          >
            كل طلباتك ومخزونك وفلوسك
            <br />
            <span className="dz-sheen-light">في لوحة واحدة.</span>
          </h1>

          <p
            className="dz-rise mx-auto mt-5 max-w-xl text-[14.5px] leading-relaxed text-white/65 sm:text-[15.5px] lg:mx-0"
            style={{ animationDelay: "180ms" }}
          >
            من رسالة على إنستغرام إلى دينار في محفظتك: التأكيد، الشحن، السواق، والربح الصافي — كل شيء مسجّل،
            ومحدّث، وتحت عينك في شاشة واحدة.
          </p>

          <div
            className="dz-rise mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center lg:justify-start"
            style={{ animationDelay: "250ms" }}
          >
            <Link
              to="/register"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-7 text-[14px] font-semibold text-navy-950 shadow-[0_22px_50px_-26px_rgba(255,255,255,0.7)] transition-colors hover:bg-white/90"
            >
              ابدأ مجاناً {trialDays} أيام
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link
              to="/lifetime"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] border border-white/25 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              عرض مدى الحياة
              <span className="num rounded-full bg-success-500/20 px-2 py-0.5 text-[11px] font-bold text-success-300">
                3,900 دج
              </span>
            </Link>
          </div>

          <ul
            className="dz-rise mt-8 grid grid-cols-2 gap-x-4 gap-y-2.5 text-start sm:max-w-lg sm:mx-auto lg:mx-0"
            style={{ animationDelay: "320ms" }}
          >
            {TRUST.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-[11.5px] text-white/60">
                <item.icon className="h-3.5 w-3.5 shrink-0 text-success-400" strokeWidth={2} />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="dz-rise" style={{ animationDelay: "220ms" }}>
          <HeroConsole />
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="flex overflow-hidden py-3.5 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="dz-ticker flex shrink-0 items-center gap-7 pe-7">
            {[...TICKER, ...TICKER].map((label, index) => (
              <span key={`${label}-${index}`} className="flex items-center gap-7 whitespace-nowrap text-[11.5px] text-white/40">
                <span className="h-1 w-1 shrink-0 rounded-full bg-success-400/70" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}