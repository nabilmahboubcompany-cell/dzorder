import { Plus, Truck } from "lucide-react";
import { CARRIER_PROVIDERS } from "@/lib/carriers/providers";

// الأسماء هنا هي نفس شركات التوصيل المبنية فعلاً في الكود (CARRIER_PROVIDERS)،
// وأي شركة تعمل على Ecotrack تُضاف من نفس التكامل.
const LABELS = {
  yalidine: "Yalidine",
  zr_express: "ZR Express",
  noest: "NOEST",
  maystro: "Maystro",
  ecotrack: "Ecotrack",
};

export default function PartnersStrip() {
  return (
    <section aria-label="شركات التوصيل" className="border-y border-border bg-card py-10 lg:py-12">
      <div className="container-page">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            <Truck className="h-3.5 w-3.5" strokeWidth={2} /> التوصيل
          </span>
          <h2 className="font-display text-[19px] font-semibold text-foreground sm:text-[22px]">
            أضف شركات التوصيل اللي تخدم بيها أنت
          </h2>
          <p className="max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
            سعر توصيل لكل ولاية، للمنزل أو للمكتب، ووصولات طباعة بعلامتك — بدون ما تفتح موقع شركة التوصيل.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {CARRIER_PROVIDERS.map((provider) => (
            <span
              key={provider.id}
              className="rounded-full border border-border bg-paper px-3.5 py-1.5 text-[11.5px] font-medium text-muted-foreground"
              dir="ltr"
            >
              {LABELS[provider.id] || provider.name}
            </span>
          ))}
          <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-3.5 py-1.5 text-[11.5px] font-medium text-foreground">
            <Plus className="h-3 w-3" strokeWidth={2.5} /> أي شركة على Ecotrack
          </span>
        </div>
      </div>
    </section>
  );
}