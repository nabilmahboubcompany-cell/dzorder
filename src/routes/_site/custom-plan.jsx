import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import CustomPlanForm from "@/components/site/CustomPlanForm";
import { PLAN_CATALOG, formatPrice } from "@/lib/plans";

const SITE_URL = "https://dzorder.base44.app";
const TITLE = "خطة مخصصة — DzOrder";
const DESCRIPTION =
  "للمؤسسات التي تحتاج أكثر من الخطط المعروضة: من 29,000 دج شهرياً مع SLA وتكاملات خاصة ومدير حساب. أرسل احتياجك ونعود إليك بعرض مكتوب.";

export const Route = createFileRoute("/_site/custom-plan")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/custom-plan` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/custom-plan` }],
  }),
  component: CustomPlanPage,
});

const included = [
  "كل شيء بلا حد: طلبيات، متاجر، فريق، مخزون",
  "اتفاقية مستوى خدمة (SLA) مكتوبة",
  "تكاملات خاصة مع أنظمتك أو شركة توصيل معيّنة",
  "مدير حساب مخصص ومكالمة إعداد",
  "دعم أولوية بقناة مباشرة",
];

function CustomPlanPage() {
  const custom = PLAN_CATALOG.find((plan) => plan.slug === "custom");

  return (
    <div className="bg-background">
      <section className="border-b border-border py-12 lg:py-16">
        <div className="container-page">
          <Link to="/pricing" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5 rotate-180" /> كل الخطط
          </Link>
          <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">خطة مخصصة</p>
              <h1 className="mt-3 font-display text-[clamp(2rem,4.6vw,3rem)] font-bold leading-[1.15] tracking-tight text-foreground">
                حجمك أكبر من الخطط؟ نبنيها على قياسك
              </h1>
              <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
                ابدأ من {formatPrice(custom.price_monthly)} دج شهرياً. أرسل احتياجك ونرجع لك بعرض مكتوب يحدد الحدود
                والسعر ومدة التنفيذ.
              </p>

              <ul className="mt-6 space-y-2">
                {included.map((item) => (
                  <li key={item} className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2.5">
                    <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                    <span className="text-[12.5px] leading-snug text-foreground">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-lg border border-border bg-paper-2 p-4 text-[11.5px] leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">كيف تسير العملية؟</p>
                <p className="mt-1">1. ترسل النموذج · 2. نراجع أرقامك ونطلب أي توضيح · 3. عرض مكتوب · 4. تفعيل الحساب.</p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <CustomPlanForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}