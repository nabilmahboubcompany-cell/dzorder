import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Flame, Lock, ShieldCheck, Sparkles, Zap } from "lucide-react";
import SeatsMeter from "@/components/site/lifetime/SeatsMeter";
import { formatPrice } from "@/lib/plans";

const INCLUDED = [
  "طلبيات وأعضاء فريق بلا حد",
  "كل شركات التوصيل والسواق",
  "المالية، المحافظ، والربح الصافي",
  "متجر وصفحات هبوط وقوالب بلا حد",
];

const BADGES = [
  { icon: Lock, label: "بلا تجديد ولا تاريخ انتهاء" },
  { icon: Zap, label: "تفعيل مباشر بعد الدفع" },
  { icon: ShieldCheck, label: "تحديثات المنصة مجاناً" },
];

/** رأس صفحة العرض: رقم واحد واضح، مقاعد محدودة، وقرار بلا تشتيت. */
export default function OfferHero({ price, total, left, percent, open }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="dz-hero-grid absolute inset-0" />
        <div className="dz-aurora dz-drift absolute -top-36 start-1/3 h-[480px] w-[480px] rounded-full blur-[130px]" />
        <div className="dz-grid-floor absolute inset-x-0 bottom-0 h-[200px]" />
      </div>

      <div className="container-page relative grid gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
        <div className="text-center lg:text-start">
          <span
            className="dz-rise inline-flex items-center gap-2 rounded-full border border-success-500/30 bg-success-500/10 px-3.5 py-1.5 text-[11.5px] font-semibold text-success-300"
            style={{ animationDelay: "40ms" }}
          >
            <Flame className="h-3.5 w-3.5" strokeWidth={2} /> عرض الإطلاق — {total} مقعداً فقط، ولا يتكرر
          </span>

          <h1
            className="dz-rise mt-5 font-display text-[clamp(2.1rem,5.4vw,3.9rem)] font-bold leading-[1.08] tracking-tight"
            style={{ animationDelay: "110ms" }}
          >
            مدى الحياة.
            <br />
            <span className="dz-sheen-light">دفعة واحدة، وبلا حدود.</span>
          </h1>

          <p
            className="dz-rise mx-auto mt-4 max-w-xl text-[14.5px] leading-relaxed text-white/60 sm:text-[15.5px] lg:mx-0"
            style={{ animationDelay: "180ms" }}
          >
            كل ميزة في DzOrder مفتوحة إلى الأبد — طلبات، فريق، متاجر، مخزون، توصيل، ومالية. بلا تجديد، بلا
            عمولة على الطلبات، وبلا ترقية بعد اليوم.
          </p>

          <div
            className="dz-rise mt-7 flex flex-wrap items-end justify-center gap-3 lg:justify-start"
            style={{ animationDelay: "240ms" }}
          >
            <span className="num font-display text-[clamp(2.6rem,8vw,4.2rem)] font-bold leading-none tracking-tight">
              {formatPrice(price)}
            </span>
            <span className="pb-2 text-[12.5px] text-white/50">دج / مرة واحدة فقط</span>
          </div>

          <div
            className="dz-rise mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center lg:justify-start"
            style={{ animationDelay: "300ms" }}
          >
            {open ? (
              <Link
                to="/checkout/$planSlug"
                params={{ planSlug: "lifetime" }}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-7 text-[14px] font-semibold text-navy-950 shadow-[0_22px_50px_-26px_rgba(255,255,255,0.65)] transition-colors hover:bg-white/90"
              >
                احجز مقعدي الآن
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </Link>
            ) : (
              <Link
                to="/pricing"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-7 text-[14px] font-semibold text-navy-950"
              >
                العرض مغلق — شوف الخطط
                <ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <Link
              to="/pricing"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              قارن بالاشتراك الشهري
            </Link>
          </div>

          <ul
            className="dz-rise mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 lg:justify-start"
            style={{ animationDelay: "360ms" }}
          >
            {BADGES.map((badge) => (
              <li key={badge.label} className="flex items-center gap-1.5 text-[11.5px] text-white/55">
                <badge.icon className="h-3.5 w-3.5 text-success-400" strokeWidth={2} />
                {badge.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="dz-rise rounded-xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur" style={{ animationDelay: "260ms" }}>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
              <Sparkles className="h-3.5 w-3.5 text-success-400" /> داخل المقعد
            </p>
            <span className="num rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-white/70">
              {formatPrice(price)} دج
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2 text-[12.5px] leading-snug text-white/75">
                <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-success-500/20">
                  <Check className="h-2.5 w-2.5 text-success-300" strokeWidth={3.5} />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <SeatsMeter total={total} left={left} percent={percent} className="mt-5" />
        </div>
      </div>
    </section>
  );
}