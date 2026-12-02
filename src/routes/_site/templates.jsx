import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Layers, Palette, Type } from "lucide-react";
import TemplatesHero from "@/components/site/templates/TemplatesHero";
import TemplateFilters from "@/components/site/templates/TemplateFilters";
import TemplateCard from "@/components/site/templates/TemplateCard";
import { STORE_TEMPLATES } from "@/lib/store-templates";
import { mediaFor } from "@/lib/template-media";
import { SiteCta } from "@/components/site/SiteCta";
import Reveal from "@/components/site/Reveal";

const SITE_URL = "https://dzorder.base44.app";
const TITLE = "قوالب المتجر — 17 اتجاهاً بصرياً جاهزاً | DzOrder";
const DESCRIPTION =
  "اختر قالب متجرك من 17 اتجاهاً بصرياً: أزياء، تجميل، تقنية، أثاث، فخامة، وأغذية. بدّل الألوان والخط والشعار، وشوف متجرك قبل النشر.";

const editable = [
  {
    icon: Palette,
    title: "الألوان والهوية",
    text: "لون أساسي وثانوي وخلفية، مع شعارك — والتبديل ينعكس على كل صفحة في المتجر.",
  },
  {
    icon: Type,
    title: "الخطوط والمسافات",
    text: "خطوط عربية مدعومة (Readex، Cairo، Tajawal، Plex) وأحجام متناسقة على كل الشاشات.",
  },
  {
    icon: Layers,
    title: "الأقسام والترتيب",
    text: "زيد، احذف، أو رتّب أقسام الصفحة الرئيسية وصفحة المنتج بلا سطر كود.",
  },
];

export const Route = createFileRoute("/_site/templates")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/templates` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/templates` }],
  }),
  component: TemplatesPage,
});

function TemplatesPage() {
  const [niche, setNiche] = useState("الكل");

  const counts = useMemo(() => {
    const map = { total: STORE_TEMPLATES.length };
    for (const template of STORE_TEMPLATES) {
      const key = mediaFor(template.value).niche;
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, []);

  const visible = useMemo(
    () => STORE_TEMPLATES.filter((template) => niche === "الكل" || mediaFor(template.value).niche === niche),
    [niche],
  );

  return (
    <>
      <TemplatesHero />

      <section className="border-b border-border bg-paper-2 py-14 lg:py-20">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المعرض</p>
              <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.16] tracking-tight text-foreground">
                اختر على حساب واش تبيع
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                {visible.length} قالباً معروضاً الآن — كل واحد يشتغل على الهاتف والتابلت والحاسوب بنفس الجودة.
              </p>
            </div>
            <Link
              to="/register"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-line-strong px-4 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-card"
            >
              ابدأ بمتجرك
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6">
            <TemplateFilters value={niche} onChange={setNiche} counts={counts} />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {visible.map((template) => (
              <TemplateCard key={template.value} template={template} />
            ))}
          </div>
        </div>
      </section>

      <Reveal>
        <section className="border-b border-border py-14 lg:py-20">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">بعد الاختيار</p>
              <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-bold leading-[1.16] tracking-tight text-foreground">
                القالب بداية… والهوية ديالك
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                ما تحتاجش مصمّم ولا مطوّر: كل شيء قابل للتعديل من داخل لوحة المتجر، والتغيير يظهر في كل الصفحات.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {editable.map((item) => (
                <div key={item.title} className="dz-panel-3d rounded-xl border border-border bg-card p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-paper-2 text-primary">
                    <item.icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <h3 className="mt-4 font-display text-[15px] font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <SiteCta />
      </Reveal>
    </>
  );
}