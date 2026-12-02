import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { STORE_TEMPLATES } from "@/lib/store-templates";
import { mediaFor } from "@/lib/template-media";

const showcase = ["aura", "bloom", "nova", "maison"];
const points = ["ألوان وخطوط حرة", "شعار وهوية باسمك", "معاينة مباشرة قبل النشر"];

export default function TemplatesHero() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "62px 62px",
            maskImage: "radial-gradient(ellipse at 30% 0%, black 10%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at 30% 0%, black 10%, transparent 70%)",
          }}
        />
        <div className="dz-drift absolute -top-32 end-[-10%] h-[420px] w-[480px] rounded-full bg-success/15 blur-[130px]" />
      </div>

      <div className="container-page relative grid gap-10 py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] font-semibold text-white/85">
            <Sparkles className="h-3.5 w-3.5 text-success" strokeWidth={2} /> {STORE_TEMPLATES.length} قالباً جاهزاً
          </span>

          <h1 className="mt-6 font-display text-[clamp(2rem,5vw,3.7rem)] font-bold leading-[1.1] tracking-tight">
            متجرك جاهز…
            <br />
            <span className="dz-sheen-light">وأنت تختار الهوية</span>
          </h1>

          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-white/60 sm:text-[16px]">
            كل قالب بنية مختلفة في الواجهة والبطاقات والترويسة — ماشي نفس الصفحة بألوان أخرى. اختر واحداً، بدّل
            الألوان والخط والشعار، وشوف متجرك مباشرة قبل ما تنشر.
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
            <Link
              to="/register"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-white px-7 text-[14px] font-semibold text-navy-950 transition-colors hover:bg-white/90"
            >
              اختر قالبك وابدأ
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link
              to="/features"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white/20 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              شوف مميزات المتجر
            </Link>
          </div>

          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/55">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={3} /> {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {showcase.map((value, index) => {
            const template = STORE_TEMPLATES.find((item) => item.value === value);
            if (!template) return null;
            const { cover } = mediaFor(value);
            return (
              <div
                key={value}
                className={`overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] ${
                  index % 2 === 1 ? "translate-y-4" : ""
                }`}
              >
                <img
                  src={cover}
                  alt={`قالب ${template.label}`}
                  loading={index < 2 ? "eager" : "lazy"}
                  className="h-28 w-full object-cover sm:h-36"
                />
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <p className="font-display text-[12px] font-semibold text-white">{template.label}</p>
                  <p className="truncate text-[10px] text-white/45">{template.origin.split("·")[1]?.trim()}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}