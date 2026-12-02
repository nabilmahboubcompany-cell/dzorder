import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Flame } from "lucide-react";
import SeatsMeter from "@/components/site/lifetime/SeatsMeter";
import { formatPrice } from "@/lib/plans";

const INCLUDED = ["طلبات وفريق بلا حد", "كل شركات التوصيل والسواق", "المالية والربح كامل", "تحديثات مجانية للأبد"];

/** بطاقة عرض مدى الحياة في الرئيسية: سعر واحد، مقاعد، وقرار. */
export default function LifetimeTeaser({ price = 3900, left = 200, total = 200, percent = 0, open = true }) {
  return (
    <section className="border-b border-border bg-paper-2 py-14 lg:py-20">
      <div className="container-page">
        <div className="dz-hero-mesh relative overflow-hidden rounded-2xl p-6 text-white sm:p-9 lg:p-11">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="dz-aurora dz-drift absolute -top-28 end-[-6%] h-[320px] w-[320px] rounded-full blur-[110px]" />
          </div>

          <div className="relative grid gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-success-500/30 bg-success-500/10 px-3 py-1 text-[11px] font-semibold text-success-300">
                <Flame className="h-3.5 w-3.5" strokeWidth={2} /> عرض الإطلاق — {total} مقعداً فقط
              </span>
              <h2 className="mt-4 font-display text-[clamp(1.7rem,4vw,2.7rem)] font-bold leading-[1.12] tracking-tight">
                دفعة واحدة، وكل المنصة لك
                <br />
                <span className="text-white/45">مدى الحياة.</span>
              </h2>
              <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-white/60">
                بلا تجديد ولا فاتورة شهرية ولا عمولة على الطلبات. أرخص من ثلاثة أشهر اشتراك، وبعد اكتمال
                المقاعد يتقفل العرض نهائياً.
              </p>

              <ul className="mt-5 grid grid-cols-2 gap-2 sm:max-w-md">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-white/70">
                    <Check className="mt-[2px] h-3 w-3 shrink-0 text-success-400" strokeWidth={3} />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
                {open ? (
                  <Link
                    to="/checkout/$planSlug"
                    params={{ planSlug: "lifetime" }}
                    className="group inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-white px-6 text-[13.5px] font-semibold text-navy-950 transition-colors hover:bg-white/90"
                  >
                    احجز مقعدي — {formatPrice(price)} دج
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  </Link>
                ) : (
                  <Link
                    to="/pricing"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-white px-6 text-[13.5px] font-semibold text-navy-950"
                  >
                    شوف الخطط المتاحة
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  to="/lifetime"
                  className="inline-flex h-11 items-center justify-center rounded-[10px] border border-white/20 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/10"
                >
                  تفاصيل العرض
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-white/12 bg-white/[0.05] p-5 backdrop-blur">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">السعر النهائي</p>
              <div className="mt-2 flex items-end gap-2">
                <span className="num font-display text-[clamp(2.2rem,7vw,3.1rem)] font-bold leading-none tracking-tight">
                  {formatPrice(price)}
                </span>
                <span className="pb-1.5 text-[12px] text-white/50">دج / مرة واحدة</span>
              </div>
              <SeatsMeter total={total} left={left} percent={percent} className="mt-4" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}