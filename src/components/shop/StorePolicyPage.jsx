import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Truck } from "lucide-react";
import StoreHeader from "@/components/shop/StoreHeader";
import StoreFooter from "@/components/shop/StoreFooter";
import { resolveStoreTheme, themeStyle } from "@/lib/storefront-theme";
import { storeDir, storeT } from "@/lib/storefront-i18n";

const meta = {
  shipping: { key: "shipping_policy", icon: Truck },
  returns: { key: "returns_policy", icon: FileText },
};

export default function StorePolicyPage({ data, kind }) {
  const t = storeT(data?.store);
  const page = meta[kind] || meta.shipping;

  if (!data) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-black/85">{t("store_unavailable")}</h1>
        <p className="mt-2 text-sm text-black/50">{t("product_unavailable_hint")}</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-black/85 px-6 py-3 text-sm font-semibold text-white">
          {t("back_home")}
        </Link>
      </div>
    );
  }

  const { store } = data;
  const theme = resolveStoreTheme(store);
  const body = kind === "returns" ? data.returns_policy : data.shipping_policy;
  const Icon = page.icon;

  return (
    <div className="min-h-screen" dir={storeDir(store)} style={themeStyle(theme)}>
      <StoreHeader store={store} />

      <div className="container-page py-8">
        <Link
          to="/shop/$slug"
          params={{ slug: store.slug }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-black/50 hover:text-black/80"
        >
          <ArrowRight className="h-3.5 w-3.5" /> {t("back_to_store")}
        </Link>

        <div className="mt-4 rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:p-8">
          <span
            className="grid h-11 w-11 place-items-center rounded-xl text-white"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            <Icon className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-black/85">{t(page.key)}</h1>
          <p className="mt-1 text-xs text-black/45">{store.name}</p>

          {body ? (
            <div className="mt-5 whitespace-pre-line text-sm leading-relaxed text-black/70">{body}</div>
          ) : (
            <p className="mt-5 rounded-xl bg-black/[0.03] px-4 py-6 text-center text-sm text-black/45">
              {t("policy_missing")}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-black/10 pt-5 text-xs">
            <Link
              to="/shop/$slug"
              params={{ slug: store.slug }}
              className="rounded-full px-4 py-2 font-semibold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--shop-primary)" }}
            >
              {t("shop_now")}
            </Link>
            <Link to="/track" className="rounded-full border border-black/15 px-4 py-2 font-semibold text-black/60 hover:text-black/85">
              {t("track_order")}
            </Link>
          </div>
        </div>
      </div>

      <StoreFooter store={store} />
    </div>
  );
}