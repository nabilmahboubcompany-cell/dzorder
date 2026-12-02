import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { FEATURE_MODULES } from "@/lib/feature-modules";

/** ربط الرئيسية بصفحة المميزات: فهرس سريع للوحدات الثمانية. */
export default function ModulesBand() {
  return (
    <section aria-label="وحدات المنصة" className="border-b border-border py-14 lg:py-20">
      <div className="container-page grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الوحدات</p>
          <h2 className="mt-4 font-display text-[clamp(1.6rem,3.6vw,2.5rem)] font-bold leading-[1.18] tracking-tight text-foreground">
            ثمانية أنظمة…
            <br />
            تشتغل كأنها نظام واحد
          </h2>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
            الطلب يخصم من المخزون، الشحنة تظهر عند السائق، والتسليم يدخل في المالية — بلا إدخال مزدوج.
          </p>
          <Link
            to="/features"
            className="group mt-6 inline-flex items-center gap-2 text-[13.5px] font-semibold text-foreground"
          >
            شوف كل المميزات بالتفصيل
            <ArrowLeft className="h-4 w-4 text-primary transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>

        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-2">
          {FEATURE_MODULES.map((module) => (
            <li key={module.key}>
              <Link
                to="/features"
                hash={module.key}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 transition-colors hover:border-line-strong"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-paper-2 text-primary">
                  <module.icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                </span>
                <span className="truncate text-[12.5px] font-medium text-foreground">{module.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}