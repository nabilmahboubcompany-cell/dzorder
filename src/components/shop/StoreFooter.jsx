import { Link } from "@tanstack/react-router";
import { Banknote, Facebook, Instagram, MapPin, MessageCircle, PackageCheck, Phone, Truck } from "lucide-react";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import StoreFloatingActions from "@/components/shop/StoreFloatingActions";
import { cn } from "@/lib/utils";

export default function StoreFooter({ store }) {
  const theme = resolveStoreTheme(store);
  const t = storeT(store);

  // شكل التذييل: ثلاثة أعمدة، وسط أو مختصر — واللون من ألوان العناصر.
  const shape = theme.footerShape || "auto";
  const centered = shape === "centered";
  const minimal = shape === "minimal";

  // نص التذييل بشفافية محسوبة من اللون المختار، فيعمل على الخلفيات الفاتحة والداكنة.
  const dim = (percent) => ({
    color: `color-mix(in srgb, var(--shop-footer-text) ${percent}%, transparent)`,
  });
  const rule = { borderColor: "color-mix(in srgb, var(--shop-footer-text) 16%, transparent)" };

  const trust = [
    { icon: Truck, label: t("trust_delivery") },
    { icon: Banknote, label: t("trust_cod") },
    { icon: PackageCheck, label: t("trust_inspection") },
  ];

  const brandBlock = (
    <div className={cn(centered && "flex flex-col items-center text-center")}>
      <h2
        className={cn(
          "font-display text-lg font-bold",
          theme.key === "elegant_boutique" && "tracking-[0.08em]",
        )}
        style={{ color: "var(--shop-footer-text)" }}
      >
        {store.name}
      </h2>
      <p className="mt-2 max-w-xs text-[12.5px] leading-relaxed" style={dim(65)}>
        {store.description || t("footer_fallback")}
      </p>
      {theme.footerNote ? (
        <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed" style={dim(50)}>
          {theme.footerNote}
        </p>
      ) : null}
      {store.whatsapp ? (
        <a
          href={`https://wa.me/${String(store.whatsapp).replace(/\D/g, "")}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-opacity hover:opacity-85"
          style={{
            backgroundColor: "color-mix(in srgb, var(--shop-footer-text) 14%, transparent)",
            color: "var(--shop-footer-text)",
          }}
        >
          <MessageCircle className="h-3.5 w-3.5" /> {t("whatsapp")}
        </a>
      ) : null}
    </div>
  );

  const contactBlock = (
    <div className={cn("space-y-2 text-[12.5px]", centered && "flex flex-col items-center")} style={dim(70)}>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.18em]" style={dim(50)}>
        {t("contact_us")}
      </h3>
      {store.phone ? (
        <a
          href={`tel:${store.phone}`}
          className="flex items-center gap-2 transition-opacity hover:opacity-100"
          dir="ltr"
        >
          <Phone className="h-4 w-4" strokeWidth={1.75} /> {store.phone}
        </a>
      ) : null}
      {store.address ? (
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} /> {store.address}
          {store.wilaya_name ? ` — ${store.wilaya_name}` : ""}
        </p>
      ) : store.wilaya_name ? (
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4" strokeWidth={1.75} /> {store.wilaya_name}
        </p>
      ) : null}
    </div>
  );

  const socialBlock = (
    <div className={cn("space-y-2 text-[12.5px]", centered && "flex flex-col items-center")} style={dim(70)}>
      <h3 className="text-[11px] font-bold uppercase tracking-[0.18em]" style={dim(50)}>
        {t("follow_us")}
      </h3>
      {store.facebook ? (
        <a
          href={store.facebook}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 transition-opacity hover:opacity-100"
        >
          <Facebook className="h-4 w-4" strokeWidth={1.75} /> {t("facebook")}
        </a>
      ) : null}
      {store.instagram ? (
        <a
          href={store.instagram}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 transition-opacity hover:opacity-100"
        >
          <Instagram className="h-4 w-4" strokeWidth={1.75} /> {t("instagram")}
        </a>
      ) : null}
      <Link to="/track" className="flex items-center gap-2 transition-opacity hover:opacity-100">
        {t("track_order")}
      </Link>
      {store.has_shipping_policy ? (
        <Link
          to="/shop/$slug/shipping"
          params={{ slug: store.slug }}
          className="flex items-center gap-2 transition-opacity hover:opacity-100"
        >
          {t("shipping_policy")}
        </Link>
      ) : null}
      {store.has_returns_policy ? (
        <Link
          to="/shop/$slug/returns"
          params={{ slug: store.slug }}
          className="flex items-center gap-2 transition-opacity hover:opacity-100"
        >
          {t("returns_policy")}
        </Link>
      ) : null}
    </div>
  );

  return (
    <footer
      className="mt-10 border-t border-black/10"
      style={{ backgroundColor: "var(--shop-footer-bg)", color: "var(--shop-footer-text)" }}
    >
      <StoreFloatingActions store={store} />

      <div className="border-b" style={rule}>
        <div className={cn("container-page grid gap-2 py-4", !minimal && "sm:grid-cols-3")}>
          {trust.map((item) => (
            <p key={item.label} className="flex items-center gap-2 text-[11.5px] font-medium" style={dim(75)}>
              <item.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} /> {item.label}
            </p>
          ))}
        </div>
      </div>

      {minimal ? (
        <div className="container-page py-6">{brandBlock}</div>
      ) : centered ? (
        <div className="container-page flex flex-col items-center gap-7 py-9 text-center">
          {brandBlock}
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-12">
            {contactBlock}
            {socialBlock}
          </div>
        </div>
      ) : (
        <div className="container-page grid gap-8 py-9 sm:grid-cols-3">
          {brandBlock}
          {contactBlock}
          {socialBlock}
        </div>
      )}

      <div className="border-t" style={rule}>
        <div
          className="container-page flex flex-col items-center justify-between gap-1.5 py-4 text-[10.5px] sm:flex-row"
          style={dim(60)}
        >
          <span>
            {t("rights")} © {new Date().getFullYear()} {store.name}
          </span>
          <Link to="/" className="transition-opacity hover:opacity-100">
            {t("powered_by")}
          </Link>
        </div>
      </div>
    </footer>
  );
}