import { MessageCircle } from "lucide-react";
import { storeT } from "@/lib/storefront-i18n";

export default function WhatsAppWidget({ store }) {
  const number = String(store?.whatsapp || "").replace(/\D/g, "");
  if (!number) return null;
  const t = storeT(store);
  const message = encodeURIComponent(t("whatsapp_help").replace("{x}", store.name || ""));

  return (
    <a
      href={`https://wa.me/${number}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label={t("contact_whatsapp")}
      className="fixed bottom-20 end-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-3.5 py-3 text-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)] transition-transform hover:scale-105 sm:bottom-5"
    >
      <MessageCircle className="h-5 w-5" strokeWidth={2} />
      <span className="hidden text-[12px] font-bold sm:inline">{t("whatsapp")}</span>
    </a>
  );
}