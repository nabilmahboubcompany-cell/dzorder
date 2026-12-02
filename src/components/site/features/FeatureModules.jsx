import { Check } from "lucide-react";
import { FEATURE_MODULES } from "@/lib/feature-modules";

export default function FeatureModules() {
  return (
    <section className="border-b border-border bg-paper-2 py-16 lg:py-24">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الوحدات</p>
          <h2 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.9rem)] font-bold leading-[1.16] tracking-tight text-foreground">
            ثمانية أنظمة… تشتغل كأنها نظام واحد
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
            كل وحدة تكمّل اللي قبلها: الطلب يخصم من المخزون، الشحنة تظهر عند السائق، والتسليم يدخل في المالية — بلا
            إدخال مزدوج.
          </p>
        </div>

        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {FEATURE_MODULES.map((module, index) => (
            <article
              key={module.key}
              id={module.key}
              className="dz-3d-card scroll-mt-36 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-paper-2 text-primary">
                  <module.icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <span className="num text-[11px] font-semibold text-muted-foreground/60">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 font-display text-[16px] font-semibold leading-snug text-foreground">
                {module.title}
              </h3>
              <p className="mt-1 text-[12px] text-primary">{module.tagline}</p>
              <ul className="mt-3 space-y-2 border-t border-border pt-3">
                {module.points.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-[12px] leading-relaxed text-muted-foreground">
                    <Check className="mt-[3px] h-3 w-3 shrink-0 text-primary" strokeWidth={3} />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}