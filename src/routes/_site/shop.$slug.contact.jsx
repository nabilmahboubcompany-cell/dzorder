import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Facebook, Instagram, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { getPublicStore } from "@/lib/public-fns";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { lookFor, radiusClassFor, resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/shop/$slug/contact")({
  loader: ({ params }) => getPublicStore({ data: { slug: params.slug } }),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `تواصل معنا — ${loaderData.store.name}` : "تواصل معنا" },
      {
        name: "description",
        content: loaderData
          ? `طرق التواصل مع ${loaderData.store.name}: الهاتف، واتساب والعنوان.`
          : "تواصل مع المتجر.",
      },
    ],
  }),
  component: StoreContactPage,
});

function StoreContactPage() {
  const data = Route.useLoaderData();

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">المتجر غير متوفر</h1>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white">
          العودة للرئيسية
        </Link>
      </div>
    );
  }

  const { store } = data;
  const theme = resolveStoreTheme(store);
  const look = lookFor(theme);
  const t = storeT(store);
  const whatsapp = String(store.whatsapp || "").replace(/\D/g, "");

  const rows = [
    store.phone
      ? { icon: Phone, label: t("contact_phone"), value: store.phone, href: `tel:${store.phone}`, ltr: true }
      : null,
    whatsapp
      ? { icon: MessageCircle, label: t("contact_whatsapp"), value: store.phone || whatsapp, href: `https://wa.me/${whatsapp}`, ltr: true }
      : null,
    store.address
      ? {
          icon: MapPin,
          label: t("contact_address"),
          value: `${store.address}${store.wilaya_name ? ` — ${store.wilaya_name}` : ""}`,
        }
      : null,
    { icon: Clock, label: t("contact_hours"), value: t("contact_hours_value") },
  ].filter(Boolean);

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />

      <div className="container-page py-9">
        <div className="max-w-2xl">
          <h1 className={cn("font-display text-2xl font-bold leading-tight sm:text-3xl", look.ink, look.boutique && "tracking-[0.04em]")}>
            {t("contact_title")}
          </h1>
          <p className={cn("mt-2 text-[13px] leading-relaxed", look.muted)}>{t("contact_sub")}</p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {rows.map((row) => {
            const body = (
              <>
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center bg-black/[0.04] text-black/55", radiusClassFor(theme))}>
                  <row.icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-black/35">{row.label}</span>
                  <span
                    className={cn("mt-0.5 block truncate text-[13px] font-semibold", look.ink)}
                    dir={row.ltr ? "ltr" : undefined}
                  >
                    {row.value}
                  </span>
                </span>
              </>
            );
            return row.href ? (
              <a
                key={row.label}
                href={row.href}
                target={row.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className={cn("flex items-center gap-3 bg-white p-4 transition-colors hover:bg-black/[0.02]", look.card, radiusClassFor(theme))}
              >
                {body}
              </a>
            ) : (
              <div key={row.label} className={cn("flex items-center gap-3 bg-white p-4", look.card, radiusClassFor(theme))}>
                {body}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {store.facebook ? (
            <a
              href={store.facebook}
              target="_blank"
              rel="noreferrer"
              className={cn("inline-flex items-center gap-2 bg-white px-4 py-2.5 text-[12px] font-semibold text-black/70 transition-colors hover:text-black", look.chip)}
            >
              <Facebook className="h-4 w-4" strokeWidth={1.75} /> {t("facebook")}
            </a>
          ) : null}
          {store.instagram ? (
            <a
              href={store.instagram}
              target="_blank"
              rel="noreferrer"
              className={cn("inline-flex items-center gap-2 bg-white px-4 py-2.5 text-[12px] font-semibold text-black/70 transition-colors hover:text-black", look.chip)}
            >
              <Instagram className="h-4 w-4" strokeWidth={1.75} /> {t("instagram")}
            </a>
          ) : null}
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className={cn("inline-flex items-center gap-2 px-4 py-2.5 text-[12px] font-bold text-white hover:opacity-90", look.btn)}
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              <MessageCircle className="h-4 w-4" /> {t("whatsapp")}
            </a>
          ) : null}
        </div>

        {store.has_shipping_policy || store.has_returns_policy ? (
          <div className={cn("mt-6 flex flex-wrap gap-x-5 gap-y-2 bg-white p-4 text-[12px]", look.card, radiusClassFor(theme))}>
            <span className={cn("inline-flex items-center gap-1.5 font-semibold", look.ink)}>
              <ShieldCheck className="h-4 w-4 text-black/40" strokeWidth={1.75} /> {t("contact_policies")}
            </span>
            {store.has_shipping_policy ? (
              <Link to="/shop/$slug/shipping" params={{ slug: store.slug }} className="font-medium text-black/55 hover:text-black/85">
                {t("shipping_policy")}
              </Link>
            ) : null}
            {store.has_returns_policy ? (
              <Link to="/shop/$slug/returns" params={{ slug: store.slug }} className="font-medium text-black/55 hover:text-black/85">
                {t("returns_policy")}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <StoreFooter store={store} />
    </div>
  );
}