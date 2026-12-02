import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { FEATURE_MODULES } from "@/lib/feature-modules";

/** كل وحدات المنصة في شبكة واحدة قصيرة: العنوان، السطر، وأهم نقطتين. */
export default function ModulesGrid() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-border bg-background py-16 lg:py-20">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كل شيء في منصة واحدة</p>
            <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              وحدات تغطي دورة البيع كاملة
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
              لا تحتاج خمس أدوات وجداول إكسل. من أول طلب حتى تسوية السائق، كل رقم يتحرك في مكانه الصحيح.
            </p>
          </div>
          <Link
            to="/features"
            className="group inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-foreground"
          >
            كل المميزات بالتفصيل
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>

        <div className="mt-8 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURE_MODULES.map((module) => (
            <article
              key={module.key}
              className="dz-lift group rounded-lg border border-border bg-card p-4"
            >
              <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-paper-2 text-foreground transition-colors group-hover:border-primary/30 group-hover:bg-accent">
                <module.icon className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <h3 className="mt-3 font-display text-[14.5px] font-semibold text-foreground">{module.title}</h3>
              <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{module.tagline}</p>
              <ul className="mt-2.5 space-y-1 border-t border-border pt-2.5">
                {module.points.slice(0, 2).map((point) => (
                  <li key={point} className="flex gap-1.5 text-[10.5px] leading-snug text-muted-foreground">
                    <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-success" />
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