import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Flame, ShieldCheck } from "lucide-react";
import HeroStage from "@/components/site/home/HeroStage";
import { formatPrice } from "@/lib/plans";
import { STORE_TEMPLATES } from "@/lib/store-templates";
import { CARRIER_PROVIDERS } from "@/lib/carriers/providers";

const points = ["بلا بطاقة بنكية", "متجر جاهز في دقائق", "دعم بالعربية"];

const stats = [
  { value: "58", label: "ولاية مغطاة" },
  { value: "0%", label: "عمولة على الطلبات" },
  { value: String(STORE_TEMPLATES.length), label: "قالب متجر" },
  { value: String(CARRIER_PROVIDERS.length), label: "شركة توصيل" },
];

export default function HomeHero({ offer }) {
  const left = Number(offer?.left ?? 200);
  const price = Number(offer?.price || 3900);

  return (
    <section aria-label="مقدمة DzOrder" className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse at 50% 12%, black 12%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 12%, black 12%, transparent 72%)",
          }}
        />
        <div className="dz-drift absolute -top-40 end-[-12%] h-[520px] w-[640px] rounded-full bg-white/[0.07] blur-[150px]" />
        <div className="dz-drift-slow absolute top-52 start-[-14%] h-[420px] w-[480px] rounded-full bg-success/15 blur-[140px]" />
        <div className="dz-grid-floor absolute inset-x-0 bottom-0 h-[300px]" />
      </div>

      <div className="container-page relative grid gap-12 pb-8 pt-12 sm:pt-16 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-10 lg:pb-10 lg:pt-20">
        <div className="animate-fade-up text-center lg:text-start">
          <Link
            to="/lifetime"
            className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-medium text-white/85 backdrop-blur transition-colors hover:border-white/30 hover:bg-white/[0.1]"
          >
            <span className="relative grid h-4 w-4 place-items-center">
              <span className="dz-pulse-dot absolute h-2 w-2 rounded-full bg-success" />
              <Flame className="h-3.5 w-3.5 text-white/70" strokeWidth={2} />
            </span>
            عرض الإطلاق: {left} مقعداً مدى الحياة بـ{formatPrice(price)} دج
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          </Link>

          <h1 className="mt-6 font-display text-[clamp(2.1rem,5.2vw,3.9rem)] font-bold leading-[1.12] tracking-tight">
            من أول رسالة على فيسبوك…
            <br />
            حتى <span className="dz-sheen-light">آخر دينار</span> في جيبك
          </h1>

          <p className="mx-auto mt-5 max-w-[580px] text-[15px] leading-relaxed text-white/65 sm:text-[16.5px] lg:mx-0">
            DzOrder منصة جزائرية تجمع متجرك، الطلبات، التأكيد، المخزون، التوصيل، السواق، والمالية في لوحة واحدة —
            باش تعرف كل يوم وين راهي فلوسك، وقداش ربحت فعلاً.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center lg:justify-start">
            <Link
              to="/register"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-7 text-[14px] font-semibold text-navy-950 shadow-[0_20px_50px_-24px_rgba(255,255,255,0.6)] transition-colors hover:bg-white/90"
            >
              ابدأ مجاناً — 7 أيام
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link
              to="/lifetime"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-7 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              شوف عرض مدى الحياة
            </Link>
          </div>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-white/55 lg:justify-start">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={3} />
                {point}
              </li>
            ))}
          </ul>

          <p className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[11.5px] text-white/60">
            <ShieldCheck className="h-4 w-4 text-success" strokeWidth={1.75} />
            صفر عمولة على طلباتك — كل دينار محصّل يبقى عندك.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[620px] animate-fade-up [animation-delay:120ms] lg:max-w-none">
          <HeroStage />
        </div>
      </div>

      <div className="container-page relative pb-12 lg:pb-16">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/[0.06] sm:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="bg-navy-950/60 px-4 py-4 text-center backdrop-blur sm:py-5">
              <span className="num font-display text-[24px] font-bold leading-none text-white">{item.value}</span>
              <p className="mt-1.5 text-[12px] leading-tight text-white/55">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}