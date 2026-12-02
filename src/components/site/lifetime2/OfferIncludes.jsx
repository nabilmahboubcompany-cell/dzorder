import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { FEATURE_MODULES } from "@/lib/feature-modules";

/** كل الوحدات مفتوحة في المقعد — بلا نجوم صغيرة ولا ترقية مخفية. */
export default function OfferIncludes() {
  return (
    <section className="border-b border-border bg-paper-2 py-16 lg:py-20">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">بلا حدود</p>
            <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              كل المنصة، مفتوحة بالكامل
            </h2>
          </div>
          <Link
            to="/features"
            className="group inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-foreground"
          >
            تفاصيل كل وحدة
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>

        <div className="mt-8 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURE_MODULES.map((module) => (
            <div key={module.key} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border bg-paper-2 text-foreground">
                  <module.icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                </span>
                <h3 className="font-display text-[13.5px] font-semibold leading-tight text-foreground">{module.title}</h3>
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
                <Check className="mt-[2px] h-3 w-3 shrink-0 text-success" strokeWidth={3} />
                {module.tagline}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}