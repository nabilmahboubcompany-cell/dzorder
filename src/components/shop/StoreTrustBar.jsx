import { Banknote, MapPin, MessageCircle, PackageCheck } from "lucide-react";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// Trust strip shared by every storefront page. The template decides whether it
// reads as a bordered strip, receipt-style rows or soft cards.
export default function StoreTrustBar({ store, theme, t, className }) {
  const look = lookFor(theme);
  const items = [
    { icon: MapPin, title: t("trust_delivery"), sub: t("trust_delivery_sub") },
    { icon: Banknote, title: t("trust_cod"), sub: t("trust_cod_sub") },
    { icon: PackageCheck, title: t("trust_inspection"), sub: t("trust_inspection_sub") },
    { icon: MessageCircle, title: t("trust_support"), sub: store?.whatsapp ? t("trust_support_sub") : store?.wilaya_name || t("trust_support_sub") },
  ];

  if (look.wocart) {
    return (
      <div className={cn("bg-white", look.card, className)}>
        <div className={cn("grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-x-reverse", look.line)}>
          {items.map((item) => (
            <div key={item.title} className={cn("flex items-start gap-2 px-3 py-3", look.line, "border-b last:border-b-0 sm:border-b-0")}>
              <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5f656f]" strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#111318]">{item.title}</p>
                <p className="truncate text-[10px] text-[#5f656f]">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {items.map((item) => (
        <div
          key={item.title}
          className={cn("flex items-start gap-2.5 bg-white px-3.5 py-3", look.card, radiusClassFor(theme))}
        >
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
            style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 12%, white)", color: "var(--shop-primary)" }}
          >
            <item.icon className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className={cn("text-[12px] font-semibold", look.ink)}>{item.title}</p>
            <p className={cn("mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed", look.muted)}>{item.sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}