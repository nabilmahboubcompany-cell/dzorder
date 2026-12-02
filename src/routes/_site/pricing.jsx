import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, CreditCard, EyeOff, Landmark, ShieldCheck, Sparkles, Timer } from "lucide-react";
import BillingFaq from "@/components/site/BillingFaq";
import DurationToggle from "@/components/site/DurationToggle";
import { PlanCard } from "@/components/site/PricingPreview";
import PricingComparison from "@/components/site/PricingComparison";
import { IncludedBand, PlanFitGuide } from "@/components/site/pricing/PricingExtras";
import { RECURRING_PLANS, durationByMonths, formatPrice, planQuote } from "@/lib/plans";

const TITLE = "الأسعار — خطط DzOrder بالدينار الجزائري";
const DESCRIPTION =
  "Starter 1,900 دج، Basic 4,900 دج، Advanced 9,900 دج، وخطة مخصصة من 29,000 دج. عرض الإطلاق: اشتراك مدى الحياة بـ3,900 دج لأول 200 بائع. تجربة 7 أيام بلا بطاقة.";

export const Route = createFileRoute("/_site/pricing")({
  validateSearch: (search) => ({
    months: [1, 3, 6, 12].includes(Number(search.months)) ? Number(search.months) : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
  }),
  component: PricingPage,
});

const notes = [
  "كل الخطط تشمل الدفع عند الاستلام، التوصيل لكل الولايات، والرتور والاستبدال.",
  "التجربة 7 أيام بكل الميزات وبلا بطاقة بنكية. بعدها تبقى الطلبات تصل لكن رقم الزبون يبقى مخفياً حتى تختار خطة.",
  "الدفع المسبق: 10% لثلاثة أشهر، 15% لستة أشهر، 20% لسنة كاملة — تُحسب على المجموع.",
  "الترقية والتخفيض متاحان في أي وقت من صفحة الاشتراك داخل لوحة التحكم.",
];

function planAction(plan, months) {
  if (plan.custom) {
    return (
      <Link
        to="/custom-plan"
        className="flex h-9 items-center justify-center rounded-md border border-line-strong text-[12px] font-semibold text-foreground transition-colors hover:bg-paper-2"
      >
        اطلب عرضاً مخصصاً
      </Link>
    );
  }
  return (
    <div className="space-y-1.5">
      <Link
        to="/checkout/$planSlug"
        params={{ planSlug: plan.slug }}
        search={{ months }}
        className="flex h-9 items-center justify-center rounded-md bg-primary text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
      >
        اختر {plan.name}
      </Link>
      <Link
        to="/plans/$planSlug"
        className="flex h-8 items-center justify-center rounded-md text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        تفاصيل الخطة
      </Link>
    </div>
  );
}

function PricingPage() {
  const search = Route.useSearch();
  const [months, setMonths] = useState(search.months || 1);
  const duration = durationByMonths(months);
  const yearly = planQuote(1900, 12);

  return (
    <div className="bg-background">
      <section className="border-b border-border py-14 text-center lg:py-20">
        <div className="container-page">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الأسعار</p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-[clamp(2rem,5vw,3.4rem)] font-bold leading-[1.14] tracking-tight text-foreground">
            خطط واضحة: تعرف واش تخلّص، وواش تدي
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
            كل خطة مكتوب فيها حدودها وميزاتها. ابدأ بتجربة 7 أيام بكل الميزات بلا بطاقة، أو اختر خطتك مباشرة
            وادفع لثلاثة أو ستة أو اثني عشر شهراً بتخفيض يصل إلى 20%.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> تجربة 7 أيام بكل الميزات
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] text-muted-foreground">
              <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} /> خصم سنوي يوفر حتى {formatPrice(yearly.savings)} دج
            </span>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-page">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">مدة الدفع</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {duration.discount > 0
                  ? `خصم ${duration.discount}% عند الدفع لـ${duration.label} — السعر المعروض شهرياً بعد الخصم`
                  : "ادفع شهرياً بلا التزام، أو اختر مدة أطول ووفّر"}
              </p>
            </div>
            <DurationToggle value={months} onChange={setMonths} />
          </div>

          <Link
            to="/lifetime"
            className="mb-4 flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary p-4 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/60">
                <Sparkles className="h-3.5 w-3.5" /> عرض الإطلاق
              </p>
              <p className="mt-1.5 font-display text-[17px] font-bold">
                اشتراك مدى الحياة — 3,900 دج دفعة واحدة، لأول 200 بائع
              </p>
              <p className="mt-1 text-[12px] text-primary-foreground/65">
                طلبات وفريق ومتجر ومخزون ومالية بلا حدود، بلا تجديد شهري.
              </p>
            </div>
            <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-white px-4 text-[12.5px] font-semibold text-navy-950">
              تفاصيل العرض <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </Link>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {RECURRING_PLANS.map((plan) => (
              <PlanCard
                key={plan.slug}
                plan={plan}
                tone="light"
                months={months}
                action={planAction(plan, months)}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-[11.5px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              لست متأكداً؟ ابدأ بالتجربة، أو{" "}
              <Link to="/custom-plan" className="font-semibold text-primary underline-offset-4 hover:underline">
                اطلب خطة مخصصة
              </Link>{" "}
              إذا كان حجمك أكبر من الخطط المعروضة.
            </p>
            <Link to="/register" className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              ابدأ التجربة <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <IncludedBand />

      <section className="border-t border-border py-14 lg:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">كيفاش تخدم</p>
            <h2 className="mt-4 font-display text-[clamp(1.6rem,3.4vw,2.4rem)] font-bold tracking-tight text-foreground">
              تجربة كاملة 7 أيام، وبعدها أنت اللي تقرّر
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              بلا التزام وبلا بطاقة. الطلبات ما تتوقّفش، ورقم الزبون يبقى مخفي حتى تختار خطتك وتفعّلها.
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: Timer,
                title: "7 أيام بكل الميزات",
                text: "تجربة كاملة تفتح الطلبات والمخزون والتوصيل والمالية والمتجر، بلا بطاقة بنكية.",
              },
              {
                icon: EyeOff,
                title: "بعد التجربة: الطلبات تكمل",
                text: "الطلبات تدخل إلى لوحتك عادي، لكن أرقام هواتف الزبائن تبقى مخفية حتى تختار خطة.",
              },
              {
                icon: ShieldCheck,
                title: "أو اشترك مباشرة",
                text: "تقدر تختار خطتك من البداية بلا تجربة، وتفعّل حسابك من أول يوم.",
              },
              {
                icon: CreditCard,
                title: "الدفع كيفاش تحب",
                text: "SlickPay ببطاقة CIB أو الذهبية، أو تحويل CCP/Baridimob مع تحقق يدوي عبر واتساب.",
              },
            ].map((item) => (
              <div key={item.title} className="dz-3d-card rounded-lg border border-border bg-card p-4">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-accent text-accent-foreground">
                  <item.icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h3 className="mt-3 font-display text-[14px] font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card py-14 lg:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">الدفع</p>
            <h2 className="mt-4 font-display text-[clamp(1.6rem,3.4vw,2.4rem)] font-bold tracking-tight text-foreground">
              كيفاش تخلّص اشتراكك
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              طريقتان فقط، وكلاهما بالدينار الجزائري: دفعة إلكترونية فورية، أو تحويل بنكي مع تحقق يدوي.
            </p>
          </div>

          <div className="mt-7 grid gap-3 lg:grid-cols-2">
            <div className="dz-3d-card rounded-lg border border-border bg-paper p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-primary">
                  <CreditCard className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-foreground">SlickPay — بطاقة CIB والذهبية</h3>
                  <p className="text-[11px] text-muted-foreground">دفع إلكتروني فوري وتفعيل تلقائي</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-border pt-4 text-[12px] leading-relaxed text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  تختار الخطة والمدة، ثم تُحوَّل إلى صفحة الدفع الآمنة.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  تُقبل بطاقة CIB البنكية وبطاقة الذهبية.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  يُفعّل الاشتراك تلقائياً بعد تأكيد الدفع، وتصلك فاتورة من صفحة الاشتراك.
                </li>
              </ul>
            </div>

            <div className="dz-3d-card rounded-lg border border-border bg-paper p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-primary">
                  <Landmark className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-foreground">تحويل CCP / Baridimob</h3>
                  <p className="text-[11px] text-muted-foreground">تحقق يدوي عبر واتساب</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-border pt-4 text-[12px] leading-relaxed text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  تُحوّل المبلغ إلى حساب المنصة وتُرسل وصل التحويل عبر واتساب.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  يتحقق الفريق من الوصل يدوياً ثم يُفعّل الاشتراك.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                  يبقى الوصل محفوظاً في سجل الاشتراك داخل لوحتك.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <PlanFitGuide />

      <section className="border-t border-border bg-paper-2 py-14 lg:py-20">
        <div className="container-page">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.4rem)] font-bold tracking-tight text-foreground">
                المقارنة التفصيلية
              </h2>
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                كل ميزة وكل حد، جنباً إلى جنب، محسوبة على مدة {duration.label}.
              </p>
            </div>
            <DurationToggle value={months} onChange={setMonths} />
          </div>

          <PricingComparison months={months} />

          <ul className="mt-5 grid gap-2 text-[11.5px] text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
            {notes.map((note) => (
              <li key={note} className="rounded-md border border-border bg-card px-3 py-2.5 leading-relaxed">
                {note}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border py-14 lg:py-20">
        <div className="container-page grid gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">أسئلة الفوترة</p>
            <h2 className="mt-4 font-display text-[clamp(1.6rem,3.4vw,2.4rem)] font-bold leading-[1.2] tracking-tight text-foreground">
              كل ما يخص الدفع والاشتراك
            </h2>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
              الأسعار بالدينار، بلا رسوم تفعيل، والإلغاء متاح في أي وقت.
            </p>
          </div>
          <div className="lg:col-span-8">
            <BillingFaq />
          </div>
        </div>
      </section>

      <section className="bg-rail py-14 text-white lg:py-16">
        <div className="container-page flex flex-col items-center gap-4 text-center">
          <h2 className="font-display text-[clamp(1.5rem,3vw,2.1rem)] font-bold tracking-tight">
            ابدأ اليوم — بلا بطاقة بنكية
          </h2>
          <p className="max-w-lg text-[13px] leading-relaxed text-rail-muted">
            جرّب المنصة كاملة لمدة 7 أيام. إذا ناسبك، اختر خطتك وادفع شهرياً أو مسبقاً بتخفيض.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/register"
              className="inline-flex h-11 items-center rounded-[10px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
            >
              ابدأ مجاناً
            </Link>
            <Link
              to="/"
              className="inline-flex h-11 items-center rounded-[10px] border border-white/20 px-6 text-[13px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              رجوع للرئيسية
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}