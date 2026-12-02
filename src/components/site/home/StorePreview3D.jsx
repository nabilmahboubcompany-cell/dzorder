import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Layers, Monitor, Smartphone } from "lucide-react";
import StoreDevice from "@/components/site/home/StoreDevice";
import { cn } from "@/lib/utils";
import { STORE_TEMPLATES } from "@/lib/store-templates";

const PICKED = ["atelier", "nova", "bloom", "mono", "horizon", "meridian"];
const picks = PICKED.map((value) => STORE_TEMPLATES.find((item) => item.value === value)).filter(Boolean);

export default function StorePreview3D() {
  const [index, setIndex] = useState(0);
  const template = picks[index] || STORE_TEMPLATES[0];

  return (
    <section id="store" className="scroll-mt-20 border-t border-border bg-background py-20 lg:py-28">
      <div className="container-page grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المتجر الإلكتروني</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            متجرك الإلكتروني،
            <br />
            جاهز من أول يوم
          </h2>
          <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-muted-foreground">
            اختر اتجاهاً بصرياً من {STORE_TEMPLATES.length} قالباً، ارفع شعارك وألوانك، واحصل على رابط متجر يستقبل
            الطلبات بدون حساب للزبون — بنفس شكل الرابط على الحاسوب والهاتف.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {picks.map((item, itemIndex) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setIndex(itemIndex)}
                aria-pressed={itemIndex === index}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                  itemIndex === index
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-line-strong hover:text-foreground",
                )}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                  style={{ background: item.colors?.primary || "#111" }}
                />
                {item.label}
              </button>
            ))}
          </div>

          <p className="mt-4 min-h-[42px] max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
            {template?.description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-[11.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5" strokeWidth={1.8} /> نسخة الحاسوب
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5" strokeWidth={1.8} /> نسخة الهاتف
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" strokeWidth={1.8} /> نفس الهوية في كل صفحة
            </span>
          </div>

          <Link
            to="/templates"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-[10px] border border-line-strong px-5 text-[13px] font-semibold text-foreground transition-colors hover:bg-paper-2"
          >
            تصفّح كل القوالب
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <StoreDevice template={template} />
      </div>
    </section>
  );
}