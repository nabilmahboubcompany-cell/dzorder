import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ShieldCheck, Sparkles } from "lucide-react";
import AppPreview from "@/components/site/AppPreview";
import HeroMotion from "@/components/site/HeroMotion";
import { STORE_TEMPLATES } from "@/lib/store-templates";

const points = ["بدون بطاقة بنكية", "تجربة مجانية 7 أيام", "دعم بالعربية"];

// قيم ثابتة مكتوبة تظهر دائماً، بلا اعتماد على جافاسكربت أو حركة عند التمرير.
const stats = [
  { value: "58", label: "ولاية جزائرية" },
  { value: String(STORE_TEMPLATES.length), label: "قوالب جاهزة" },
  { value: "0%", label: "عمولة على الطلبات" },
  { value: "7", label: "أيام تجربة كاملة" },
];

export function HeroSection() {
  return (
    <section aria-label="مقدمة DzOrder" className="relative overflow-hidden bg-background">
      <HeroMotion />

      <div className="container-page relative grid gap-10 pt-10 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12 lg:pt-16">
        <div className="animate-fade-up text-center lg:text-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-card px-3.5 py-1.5 text-[11.5px] font-medium text-muted-foreground shadow-[0_1px_0_rgba(255,255,255,0.6)_inset]">
            <Sparkles className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
            منصة جزائرية للدفع عند الاستلام
          </span>

          <h1 className="mt-6 font-display text-[clamp(2.1rem,5.4vw,3.85rem)] font-bold leading-[1.14] tracking-tight text-foreground">
            من أول نقرة…
            <br />
            حتى <span className="dz-sheen-text">الدينار في يدك</span>
          </h1>

          <p className="mx-auto mt-5 max-w-[560px] animate-fade-up text-[15px] leading-relaxed text-muted-foreground [animation-delay:90ms] sm:text-[16.5px] lg:mx-0">
            الطلبات، المخزون، التوصيل، التحصيل، والمالية في لوحة واحدة — مع متجر إلكتروني وصفحات هبوط
            تحوّل الزائر إلى طلب مؤكد.
          </p>

          <div className="mt-7 flex animate-fade-up flex-col items-stretch justify-center gap-2.5 [animation-delay:170ms] sm:flex-row sm:items-center lg:justify-start">
            <Link
              to="/register"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-primary px-7 text-[14px] font-semibold text-primary-foreground shadow-[0_18px_36px_-22px_hsl(var(--primary))] transition-colors hover:bg-brand-600"
            >
              ابدأ مجاناً — 7 أيام
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong bg-card px-7 text-[14px] font-semibold text-foreground transition-colors hover:bg-paper-2"
            >
              شاهد الأسعار
            </Link>
          </div>

          <ul className="mt-5 flex animate-fade-up flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground [animation-delay:240ms] lg:justify-start">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} />
                {point}
              </li>
            ))}
          </ul>

          <p className="mt-6 inline-flex animate-fade-up items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[11.5px] text-muted-foreground [animation-delay:310ms]">
            <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.75} />
            الطلبات محمية من السبام والتكرار، وكل دينار محصّل مسجّل في الخزينة.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[560px] animate-fade-up [animation-delay:140ms] lg:max-w-none">
          <AppPreview />
        </div>
      </div>

      <div className="container-page relative mt-12 lg:mt-16">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border bg-card px-4 py-4 text-center transition-colors hover:border-line-strong sm:py-5"
            >
              <span className="num font-display text-[24px] font-bold leading-none text-foreground">{item.value}</span>
              <p className="mt-1.5 text-[12px] leading-tight text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}