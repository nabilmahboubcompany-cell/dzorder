import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import TemplateCard from "@/components/site/templates/TemplateCard";
import { STORE_TEMPLATES } from "@/lib/store-templates";

const FEATURED = ["aura", "nova", "bloom", "horizon", "runway", "maison"];

export default function StoreShowcase() {
  const featured = FEATURED.map((value) => STORE_TEMPLATES.find((item) => item.value === value)).filter(Boolean);

  return (
    <section id="templates" className="scroll-mt-20 border-t border-border bg-card py-20 lg:py-28">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">القوالب</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-foreground">
              متجر جاهز بهويتك
            </h2>
            <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
              {STORE_TEMPLATES.length} اتجاهاً بصرياً، لكل واحد بنية مختلفة في الواجهة والبطاقات والترويسة. اختر
              قالباً، بدّل الألوان والخط، وارفع شعارك — وكل صفحة في متجرك تتغيّر معاك.
            </p>
          </div>
          <Link
            to="/templates"
            className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-line-strong px-4 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-paper-2"
          >
            شوف كل القوالب
            <ArrowLeft className="h-3.5 w-3.5 text-primary transition-transform group-hover:-translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((template) => (
            <TemplateCard key={template.value} template={template} />
          ))}
        </div>
      </div>
    </section>
  );
}