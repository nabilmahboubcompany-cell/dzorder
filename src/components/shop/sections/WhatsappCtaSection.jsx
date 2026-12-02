import { MessageCircle } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function WhatsappCtaSection({ section, store = {}, theme }) {
  const v = section.values || {};
  const phone = String(store.whatsapp || store.phone || "").replace(/[^\d]/g, "");
  const look = lookFor(theme);

  return (
    <section className={cn("pt-8", look.section)}>
      <div
        className={cn("flex flex-col items-center gap-3 p-5 text-center", look.card, radiusClassFor(theme))}
        style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 8%, white)" }}
      >
        <SectionHeading title={v.title} description={v.subtitle} theme={theme} className="justify-center text-center" />
        {phone ? (
          <a
            href={`https://wa.me/${phone}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-semibold text-white"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            <MessageCircle className="h-4 w-4" />
            {v.cta_label || "راسلنا على واتساب"}
          </a>
        ) : (
          <p className={cn("text-[11.5px]", look.muted)}>أضف رقم واتساب المتجر من الإعدادات لتفعيل الزر.</p>
        )}
        {v.note ? <p className={cn("text-[10.5px]", look.muted)}>{v.note}</p> : null}
      </div>
    </section>
  );
}