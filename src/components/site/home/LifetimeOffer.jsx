import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock, Flame, Users } from "lucide-react";
import { formatPrice } from "@/lib/plans";

const included = [
  "طلبيات بلا حد — للأبد",
  "فريق بلا حد وكل الصلاحيات",
  "متجر وصفحات هبوط وقوالب بلا حد",
  "المخزون والمالية كاملة + نقطة بيع",
  "كل شركات التوصيل والتكاملات",
  "كل التحديثات المستقبلية مجاناً",
];

export default function LifetimeOffer({ offer }) {
  const total = Number(offer?.total || 200);
  const left = Number(offer?.left ?? total);
  const percent = Math.min(100, Math.max(0, Number(offer?.percent) || 0));
  const open = offer ? offer.open !== false : true;
  const price = Number(offer?.price || 3900);
  const advancedYear = 9900 * 12;

  return (
    <section
      id="offer"
      className="relative isolate scroll-mt-20 overflow-hidden bg-primary py-20 text-primary-foreground lg:py-28"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)",
            backgroundSize: "58px 58px",
            maskImage: "radial-gradient(ellipse at 70% 20%, black 10%, transparent 68%)",
            WebkitMaskImage: "radial-gradient(ellipse at 70% 20%, black 10%, transparent 68%)",
          }}
        />
        <div className="dz-drift absolute -top-24 end-[-8%] h-[420px] w-[420px] rounded-full bg-success/20 blur-[130px]" />
      </div>

      <div className="container-page relative grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11.5px] font-semibold">
            <Flame className="h-3.5 w-3.5" strokeWidth={2} />
            عرض الإطلاق — {left} مقعداً من {total}
          </span>

          <h2 className="mt-6 font-display text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1.12] tracking-tight">
            دفعة واحدة…
            <br />
            والمنصة كاملة لك، للأبد
          </h2>

          <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-primary-foreground/70">
            {formatPrice(price)} دج مرة واحدة بدل 9,900 دج كل شهر. بلا تجديد، بلا حدود على الطلبات أو الفريق، وبلا
            عمولة — عرض لأول {total} بائع فقط، ومقفول نهائياً بعدهم.
          </p>

          <div className="mt-7 flex flex-wrap items-end gap-3">
            <span className="num font-display text-[clamp(2.6rem,6vw,4rem)] font-bold leading-none tracking-tight">
              {formatPrice(price)}
            </span>
            <span className="pb-1 text-[13px] text-primary-foreground/60">دج / مرة واحدة — مدى الحياة</span>
          </div>

          <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-primary-foreground/50">
            للمقارنة: خطة Advanced وحدها = {formatPrice(advancedYear)} دج في السنة. هنا تدفع مرة واحدة وتوقف العدّاد.
          </p>

          <div className="mt-7 max-w-md rounded-xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur">
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" strokeWidth={2} /> {left} مقعد متبقٍ
              </span>
              <span className="text-primary-foreground/60">من {total}</span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-success transition-all duration-700"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-primary-foreground/55">
              <Clock className="h-3 w-3" strokeWidth={2} /> عند اكتمال العدد يُغلق العرض نهائياً ولا يعود.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur lg:p-7">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/55">
            كل شيء، بلا حدود
          </p>
          <ul className="mt-4 space-y-2.5">
            {included.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-[3px] h-4 w-4 shrink-0 text-success" strokeWidth={3} />
                <span className="text-[13px] leading-snug text-primary-foreground/85">{item}</span>
              </li>
            ))}
          </ul>

          {open ? (
            <Link
              to="/checkout/$planSlug"
              params={{ planSlug: "lifetime" }}
              className="group mt-6 flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white text-[14px] font-semibold text-navy-950 transition-colors hover:bg-white/90"
            >
              احجز مقعدك الآن — {formatPrice(price)} دج
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
          ) : (
            <div className="mt-6 rounded-[10px] border border-white/20 px-4 py-3 text-center text-[13px] font-semibold text-primary-foreground/80">
              اكتمل عدد المقاعد — العرض مغلق
            </div>
          )}

          <Link
            to="/lifetime"
            className="mt-2 flex h-11 items-center justify-center rounded-[10px] border border-white/20 text-[12.5px] font-semibold text-primary-foreground/85 transition-colors hover:bg-white/10"
          >
            كل تفاصيل العرض
          </Link>

          <p className="mt-3 text-center text-[10.5px] leading-relaxed text-primary-foreground/50">
            بلا تجربة 7 أيام: الدفع يفعّل اشتراكك مدى الحياة مباشرة، بلا تاريخ انتهاء.
          </p>
        </div>
      </div>
    </section>
  );
}