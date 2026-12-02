import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Flame, ShieldCheck } from "lucide-react";
import SeatsMeter from "@/components/site/lifetime/SeatsMeter";
import { formatPrice } from "@/lib/plans";

const trust = ["دفعة واحدة فقط", "بلا تجديد ولا فاتورة شهرية", "كل التحديثات مجاناً", "دعم بالعربية"];

export default function LifetimeHero({ total, left, percent, price, open }) {
  const advancedYear = 9900 * 12;

  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "62px 62px",
            maskImage: "radial-gradient(ellipse at 50% 0%, black 12%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 12%, transparent 70%)",
          }}
        />
        <div className="dz-drift absolute -top-32 start-1/2 h-[460px] w-[560px] -translate-x-1/2 rounded-full bg-success/15 blur-[140px]" />
        <div className="dz-grid-floor absolute inset-x-0 bottom-0 h-[240px]" />
      </div>

      <div className="container-page relative grid gap-10 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-14 lg:py-20">
        <div className="text-center lg:text-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold text-white/85">
            <Flame className="h-3.5 w-3.5" strokeWidth={2} /> عرض الإطلاق — {total} مقعداً فقط
          </span>

          <h1 className="mt-6 font-display text-[clamp(2.1rem,5.2vw,3.9rem)] font-bold leading-[1.1] tracking-tight">
            مدى الحياة. دفعة واحدة.
            <br />
            <span className="dz-sheen-light">بلا حدود… وبلا تجديد.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-[16px] lg:mx-0">
            كل ميزات المنصة، مفتوحة بالكامل، إلى الأبد — بثمن أرخص من ثلاثة أشهر اشتراك. لأول {total} بائع
            جزائري، وبعدهم يتقفل العرض نهائياً.
          </p>

          <div className="mt-8 flex flex-wrap items-end justify-center gap-3 lg:justify-start">
            <span className="num font-display text-[clamp(2.8rem,8vw,4.6rem)] font-bold leading-none tracking-tight">
              {formatPrice(price)}
            </span>
            <span className="pb-2 text-[13px] text-white/55">دج / مرة واحدة</span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-white/45">
            بدل {formatPrice(advancedYear)} دج في السنة مع خطة Advanced — يعني سعر 12 يوم فقط من اشتراك شهري.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center lg:justify-start">
            {open ? (
              <Link
                to="/checkout/$planSlug"
                params={{ planSlug: "lifetime" }}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-8 text-[14px] font-semibold text-navy-950 shadow-[0_20px_50px_-24px_rgba(255,255,255,0.6)] transition-colors hover:bg-white/90"
              >
                احجز مقعدك الآن
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </Link>
            ) : (
              <span className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-8 text-[14px] font-semibold text-white/70">
                اكتمل عدد المقاعد — العرض مغلق
              </span>
            )}
            <a
              href="#what"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-7 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              شوف واش راك تاخذ
            </a>
          </div>

          <p className="mt-4 text-[11.5px] text-white/45">
            بلا تجربة 7 أيام: تدفع مرة واحدة، ويتفعّل اشتراكك مدى الحياة مباشرة — بلا تاريخ انتهاء.
          </p>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-white/50 lg:justify-start">
            {trust.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={3} /> {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">السعر بعد اليوم</p>
            <p className="num mt-2 font-display text-[38px] font-bold leading-none text-white">0 دج</p>
            <p className="mt-2 text-[12px] leading-relaxed text-white/55">
              ما كاينش تجديد، ما كاينش «فاتورة الشهر الجاي»، وما كاينش رفع سعر يمسّك. اللي دفعته اليوم هو آخر ما
              تدفعه.
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-success/25 bg-success/10 px-3 py-2 text-[11.5px] text-white/75">
              <ShieldCheck className="h-4 w-4 shrink-0 text-success" strokeWidth={2} />
              صفر عمولة على الطلبات — كل دينار محصّل يبقى عندك.
            </div>
          </div>

          <SeatsMeter total={total} left={left} percent={percent} />
        </div>
      </div>
    </section>
  );
}