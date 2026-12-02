import { Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles } from "lucide-react";

const stats = [
  { value: "12", label: "وحدة تشغيل" },
  { value: "58", label: "ولاية مغطاة" },
  { value: "0%", label: "عمولة على الطلبات" },
  { value: "7", label: "أيام تجربة" },
];

export default function FeaturesHero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "62px 62px",
            maskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 72%)",
          }}
        />
        <div className="dz-drift absolute -top-40 start-1/2 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-success/15 blur-[130px]" />
      </div>

      <div className="container-page relative py-16 text-center sm:py-20 lg:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold text-white/85">
          <Sparkles className="h-3.5 w-3.5 text-success" strokeWidth={2} /> جولة كاملة في المنصة
        </span>

        <h1 className="mx-auto mt-6 max-w-3xl font-display text-[clamp(2rem,5.4vw,4rem)] font-bold leading-[1.1] tracking-tight">
          كل واش يحتاجه بائع جزائري…
          <br />
          <span className="dz-sheen-light">في لوحة واحدة</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-[14.5px] leading-relaxed text-white/60 sm:text-[16px]">
          الطلبات، التأكيد، المخزون، الباركود، نقطة البيع، التوصيل، السواق، والمالية — وحدات مبنية على طريقة البيع
          الجزائرية، تشتغل مع بعضها بلا نسخ ولصق بين أدوات.
        </p>

        <div className="mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
          <Link
            to="/register"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-8 text-[14px] font-semibold text-navy-950 transition-colors hover:bg-white/90"
          >
            ابدأ تجربة 7 أيام
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          </Link>
          <Link
            to="/pricing"
            className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-7 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
          >
            شوف الأسعار
          </Link>
        </div>

        <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-navy-950/80 px-4 py-5">
              <dt className="sr-only">{stat.label}</dt>
              <dd className="num font-display text-[26px] font-bold leading-none tracking-tight text-white">
                {stat.value}
              </dd>
              <p className="mt-2 text-[11px] text-white/50">{stat.label}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}