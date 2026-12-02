import Logo from "@/components/brand/Logo";
import { BarChart3, PackageCheck, ShieldCheck, Truck } from "lucide-react";

// Full-screen split layout shared by the auth pages: the form sits on a quiet
// paper surface, and a deep brand panel carries the promise of the product.
const POINTS = [
  { icon: PackageCheck, title: "طلبات في مكان واحد", line: "من المتجر وصفحات الهبوط والطلبات اليدوية." },
  { icon: Truck, title: "توصيل وسواق", line: "شركات التوصيل، الأجور، والتتبع من نفس اللوحة." },
  { icon: BarChart3, title: "أرقام حقيقية", line: "ربح صافٍ بعد التوصيل والإعلانات، لا أرقام مبيعات فقط." },
];

export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1fr_1.02fr]">
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8">
            <Logo />
            <div className="mt-8 flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-card text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[25px] font-bold leading-tight tracking-tight text-foreground sm:text-[27px]">
                  {title}
                </h1>
                {subtitle ? <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{subtitle}</p> : null}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_28px_70px_-46px_rgba(11,38,30,0.4)] sm:p-8">
            {children}
          </div>

          {footer ? <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p> : null}

          <p className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>اتصال مشفّر</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 DzOrder</span>
            <span aria-hidden="true">·</span>
            <span>منصة جزائرية</span>
          </p>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-rail lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-primary/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-rail-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_2px] shadow-primary/60" />
            DzOrder · نظام تشغيل التجارة
          </span>
          <h2 className="mt-7 max-w-[440px] font-display text-[34px] font-bold leading-[1.2] tracking-tight text-white xl:text-[40px]">
            من أول طلب…
            <br />
            حتى آخر دينار محصّل.
          </h2>
          <p className="mt-4 max-w-[420px] text-[13.5px] leading-relaxed text-rail-foreground">
            لوحة واحدة تجمع الطلبات والمخزون والتوصيل والتحصيل والمالية، مع متجر إلكتروني وصفحات هبوط
            جاهزة للبيع.
          </p>
        </div>

        <ul className="relative mt-10 space-y-4">
          {POINTS.map((point) => (
            <li key={point.title} className="flex items-start gap-3.5">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-primary">
                <point.icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-white">{point.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-rail-muted">{point.line}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="relative mt-12 grid grid-cols-3 divide-x divide-x-reverse divide-white/10 border-t border-white/10 pt-6">
          {[
            { value: "58", label: "ولاية" },
            { value: "0", label: "عمولة على الطلبات" },
            { value: "7", label: "أيام تجربة" },
          ].map((item) => (
            <div key={item.label} className="px-3 first:ps-0">
              <p className="num font-display text-[22px] font-bold leading-none text-white">{item.value}</p>
              <p className="mt-1.5 text-[10.5px] leading-tight text-rail-muted">{item.label}</p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}