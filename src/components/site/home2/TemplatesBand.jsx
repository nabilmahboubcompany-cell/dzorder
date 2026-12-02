import { Link } from "@tanstack/react-router";
import { ArrowLeft, Plug } from "lucide-react";
import { STORE_TEMPLATES } from "@/lib/store-templates";

const CHANNELS = ["Yalidine", "ZR Express", "NOEST", "Maystro", "Ecotrack", "Shopify", "YouCan", "Google Sheets"];

/** نصفان قصيران: قوالب المتجر + التكاملات — يغني عن قسمين كاملين. */
export default function TemplatesBand() {
  const templates = STORE_TEMPLATES.slice(0, 3);

  return (
    <section className="border-b border-border bg-background py-16 lg:py-20">
      <div className="container-page grid gap-3 lg:grid-cols-2">
        <div id="templates" className="scroll-mt-20 rounded-lg border border-border bg-card p-5 lg:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-primary">القوالب</p>
              <h2 className="mt-2 font-display text-[19px] font-bold leading-tight text-foreground">
                متجر يلبس هويتك، ماشي قالب عام
              </h2>
            </div>
            <Link
              to="/templates"
              className="group inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              الكل
              <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {templates.map((template) => (
              <div key={template.value} className="overflow-hidden rounded-md border border-border">
                <div
                  className="flex h-[64px] flex-col justify-end p-2"
                  style={{ background: template.colors.background }}
                >
                  <span className="h-1.5 w-8 rounded-full" style={{ background: template.colors.primary }} />
                  <span
                    className="mt-1 h-1 w-12 rounded-full opacity-60"
                    style={{ background: template.colors.secondary }}
                  />
                  <span
                    className="mt-1.5 h-4 w-10 rounded-sm"
                    style={{ background: template.colors.primary }}
                  />
                </div>
                <p className="bg-paper-2 px-2 py-1.5 text-[10.5px] font-semibold text-foreground">{template.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
            ألوان، خطوط، أقسام، وصفحات هبوط — كلها قابلة للتعديل من المحرر، بلا سطر كود.
          </p>
        </div>

        <div id="integrations" className="scroll-mt-20 rounded-lg border border-border bg-card p-5 lg:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-primary">التكاملات</p>
              <h2 className="mt-2 font-display text-[19px] font-bold leading-tight text-foreground">
                مربوطة بأدواتك الحالية
              </h2>
            </div>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border bg-paper-2 text-foreground">
              <Plug className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {CHANNELS.map((channel) => (
              <span
                key={channel}
                className="rounded-full border border-border bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-foreground"
              >
                {channel}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
            شركات التوصيل الجزائرية، متاجرك على Shopify وYouCan، وجداول Google — بلا نسخ ولصق يدوي.
          </p>
        </div>
      </div>
    </section>
  );
}