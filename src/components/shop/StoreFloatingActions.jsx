import { useEffect, useState } from "react";
import { ArrowUp, Facebook, MessageCircle, Phone } from "lucide-react";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";

// أزرار المحادثة العائمة وزر العودة للأعلى — تُضبط من تبويب «عام» في المحرر.
export default function StoreFloatingActions({ store }) {
  const theme = resolveStoreTheme(store);
  const t = storeT(store);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    if (!theme.backToTop) return undefined;
    const onScroll = () => setShowTop(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [theme.backToTop]);

  const number = String(store?.whatsapp || "").replace(/\D/g, "");
  const phone = String(store?.phone || "").replace(/\D/g, "");
  const message = encodeURIComponent(t("whatsapp_help").replace("{x}", store.name || ""));

  const actions = [
    theme.showWhatsapp && number
      ? {
          key: "whatsapp",
          href: `https://wa.me/${number}?text=${message}`,
          label: t("contact_whatsapp"),
          Icon: MessageCircle,
          style: { backgroundColor: "#25D366", color: "#fff" },
        }
      : null,
    theme.showMessenger && theme.messengerLink
      ? {
          key: "messenger",
          href: theme.messengerLink,
          label: "ماسنجر",
          Icon: Facebook,
          style: { backgroundColor: "#0084FF", color: "#fff" },
        }
      : null,
    theme.showCall && phone
      ? {
          key: "call",
          href: `tel:${phone}`,
          label: t("contact_us"),
          Icon: Phone,
          style: { backgroundColor: "var(--shop-primary)", color: "#fff" },
        }
      : null,
  ].filter(Boolean);

  if (!actions.length && !theme.backToTop) return null;

  return (
    <div className="fixed bottom-20 end-4 z-40 flex flex-col items-end gap-2 sm:bottom-5">
      {theme.backToTop && showTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="العودة للأعلى"
          className="grid h-10 w-10 place-items-center rounded-full border border-black/10 bg-white/95 text-black/70 shadow-[0_10px_26px_-14px_rgba(0,0,0,0.5)] backdrop-blur transition-transform hover:-translate-y-0.5"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      ) : null}
      {actions.map(({ key, href, label, Icon, style }) => (
        <a
          key={key}
          href={href}
          target={key === "call" ? undefined : "_blank"}
          rel="noreferrer"
          aria-label={label}
          className="grid h-11 w-11 place-items-center rounded-full shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)] transition-transform hover:scale-105"
          style={style}
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
        </a>
      ))}
    </div>
  );
}