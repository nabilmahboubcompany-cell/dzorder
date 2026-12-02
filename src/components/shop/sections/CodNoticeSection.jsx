import { Banknote, MapPin } from "lucide-react";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function CodNoticeSection({ section, store = {}, theme }) {
  const v = section.values || {};
  const look = lookFor(theme);

  return (
    <section className="pt-6">
      <div className={cn("flex items-start gap-3 bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}>
        <Banknote className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--shop-primary)" }} strokeWidth={1.8} />
        <div>
          <p className={cn("text-[12.5px] font-semibold", look.ink)}>{v.title}</p>
          <p className={cn("mt-1 text-[11.5px] leading-relaxed", look.muted)}>{v.text}</p>
          {v.show_wilaya && store.wilaya_name ? (
            <p className={cn("mt-1.5 inline-flex items-center gap-1 text-[11px]", look.muted)}>
              <MapPin className="h-3 w-3" /> يشحن من {store.wilaya_name}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}