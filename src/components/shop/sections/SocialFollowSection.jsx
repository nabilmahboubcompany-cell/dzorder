import { Facebook, Instagram, MessageCircle } from "lucide-react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import { cn } from "@/lib/utils";

export default function SocialFollowSection({ section, store, theme }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const t = storeT(store);
  const links = [
    values.show_facebook !== false && store.facebook
      ? { href: store.facebook, label: t("facebook"), Icon: Facebook }
      : null,
    values.show_instagram !== false && store.instagram
      ? { href: store.instagram, label: t("instagram"), Icon: Instagram }
      : null,
    values.show_whatsapp !== false && store.whatsapp
      ? { href: `https://wa.me/${String(store.whatsapp).replace(/\D/g, "")}`, label: t("whatsapp"), Icon: MessageCircle }
      : null,
  ].filter(Boolean);

  return (
    <section className={look.section}>
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeading title={values.title || t("follow_us")} description={values.subtitle || values.note} theme={theme} />
        {links.length ? (
          <div className="flex flex-wrap items-center gap-2">
            {links.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "inline-flex items-center gap-1.5 border border-black/10 bg-white px-3.5 py-2 text-[11.5px] font-semibold transition-colors hover:border-black/25",
                  look.btn,
                  look.ink,
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}