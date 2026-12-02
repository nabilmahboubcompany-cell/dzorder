import { ShoppingBag, ShoppingCart, Truck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { gridClassFor, lookFor, themeStyle } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import ProductCard from "@/components/shop/ProductCard";
import { cn } from "@/lib/utils";

function PreviewHero({ store, theme }) {
  const solid = { background: "linear-gradient(120deg, var(--shop-primary), var(--shop-secondary))" };
  const look = lookFor(theme);

  if (theme.hero === "editorial") {
    return (
      <div className="flex flex-col items-center gap-1 px-4 pb-3 pt-5 text-center">
        <p className={cn("text-[9px] font-bold uppercase tracking-[0.28em]", look.muted)}>{store.wilaya_name || "DZORDER"}</p>
        <p className={cn("font-display text-base font-extrabold leading-tight", look.ink)}>{store.name || "اسم متجرك"}</p>
        <p className={cn("line-clamp-1 text-[10px]", look.muted)}>{store.description || "وصف مختصر لمتجرك"}</p>
        <span className="mt-1 h-5 w-16 rounded-full" style={{ backgroundColor: "var(--shop-primary)" }} />
      </div>
    );
  }

  if (theme.hero === "split") {
    return (
      <div className="grid grid-cols-2">
        <div className="flex flex-col justify-center gap-1 px-3 py-4">
          <p className={cn("font-display text-[13px] font-extrabold leading-tight", look.ink)}>{store.name || "اسم متجرك"}</p>
          <p className={cn("line-clamp-1 text-[9.5px]", look.muted)}>{store.description || "وصف مختصر"}</p>
          <span className="mt-1 h-4 w-12 rounded-full" style={{ backgroundColor: "var(--shop-primary)" }} />
        </div>
        <div className="min-h-24" style={solid} />
      </div>
    );
  }

  if (theme.hero === "block") {
    return (
      <div className="flex flex-col items-center gap-1 px-4 py-6 text-center" style={{ backgroundColor: "var(--shop-primary)" }}>
        <p className="font-display text-base font-extrabold text-white">{store.name || "اسم متجرك"}</p>
        <p className="line-clamp-1 text-[9.5px] text-white/75">{store.description || "وصف مختصر"}</p>
        <span className="mt-1 h-4 w-14 rounded-full bg-white" />
      </div>
    );
  }

  if (theme.hero === "spotlight") {
    return (
      <div className="flex flex-col items-center gap-1 px-4 py-6 text-center" style={{ backgroundColor: "var(--shop-secondary)" }}>
        <p className="font-display text-base font-extrabold text-white">{store.name || "اسم متجرك"}</p>
        <p className="line-clamp-1 text-[9.5px] text-white/70">{store.description || "وصف مختصر"}</p>
        <span className="mt-1 h-4 w-14 rounded-full" style={{ backgroundColor: "var(--shop-primary)" }} />
      </div>
    );
  }

  if (theme.hero === "parcel") {
    return (
      <div className="grid grid-cols-2 gap-2 border-b border-[#dfe2e6] px-3 py-3">
        <div className="flex flex-col justify-center gap-1">
          <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#5f656f]">DZ · COD</p>
          <p className="font-display text-sm font-bold leading-tight text-[#111318]">{store.name || "اسم متجرك"}</p>
          <span className="mt-1 w-fit rounded-[3px] px-2 py-1 text-[9px] font-bold text-white" style={{ backgroundColor: "var(--shop-primary)" }}>
            اطلب الآن
          </span>
        </div>
        <div className="overflow-hidden rounded-[4px] border border-[#dfe2e6]">
          <div className="flex items-center justify-between border-b border-[#dfe2e6] px-1.5 py-1 text-[7px] font-bold uppercase tracking-widest text-[#474d57]">
            <span>وصل</span>
            <span>DZ</span>
          </div>
          <div className="grid h-10 place-items-center bg-[#f1f2f4] text-[8px] text-[#5f656f]">صورة المنتج</div>
          <div className="bg-[#111318] px-1.5 py-1 text-[7px] font-semibold text-white">الدفع عند الاستلام</div>
        </div>
      </div>
    );
  }

  if (theme.hero === "waybill") {
    return (
      <div className="border-b-[3px] border-[#111318] bg-white px-3 py-3">
        <p className="text-[8px] font-bold uppercase tracking-[0.24em] text-[#5f656f]">WOCART · DZ</p>
        <p className="mt-1 font-display text-sm font-bold text-[#111318]">{store.name || "اسم متجرك"}</p>
        <div className="mt-2 grid grid-cols-4 divide-x divide-[#dfe2e6] border-t border-[#dfe2e6] bg-[#f1f2f4]">
          {["الدفع", "التوصيل", "المعاينة", "الحساب"].map((label) => (
            <span key={label} className="px-1 py-1 text-center text-[7px] text-[#474d57]">
              {label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (theme.hero === "route") {
    return (
      <div className="px-3 py-3 text-center">
        <p className="text-[8px] font-bold uppercase tracking-[0.24em] text-[#5f656f]">DZ</p>
        <p className="mt-1 font-display text-sm font-bold text-[#111318]">{store.name || "اسم متجرك"}</p>
        <div className="relative mt-3">
          <div aria-hidden="true" className="absolute inset-x-0 top-1.5 border-t border-dashed border-[#474d57]" />
          <div className="relative flex justify-between">
            {[1, 2, 3].map((step) => (
              <span key={step} className="num grid h-3 w-3 place-items-center rounded-full border border-[#111318] bg-white text-[6px] font-bold">
                {step}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "luxe") {
    return (
      <div className="grid grid-cols-2 items-center gap-2 px-3 py-3">
        <div className="order-2 lg:order-1">
          <p className="text-[7px] font-semibold uppercase tracking-[0.24em] text-[#8A7355]">{store.wilaya_name || "COLLECTION"}</p>
          <p className="mt-1 font-display text-[13px] font-semibold leading-tight text-[#1C1B19]">{store.name || "اسم متجرك"}</p>
          <p className={cn("line-clamp-1 text-[9px]", look.muted)}>{store.description || "وصف مختصر"}</p>
          <span className="mt-1 block h-3.5 w-12" style={{ backgroundColor: "var(--shop-primary)" }} />
        </div>
        <div className="order-1 border border-[#1C1B19]/10 p-0.5 lg:order-2">
          <div className="h-20 w-full" style={solid} />
        </div>
      </div>
    );
  }

  if (theme.hero === "minimal") {
    return (
      <div className="flex flex-col items-center gap-1 px-4 pb-2 pt-5 text-center">
        <p className="text-[7px] uppercase tracking-[0.34em] text-black/35">{store.wilaya_name || "STORE"}</p>
        <p className="font-display text-[15px] font-light leading-tight text-[#111111]">{store.name || "اسم متجرك"}</p>
        <div className="flex items-center gap-1.5">
          <span className="h-px w-4 bg-black/15" />
          <span className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#111111]">اطلب الآن</span>
          <span className="h-px w-4 bg-black/15" />
        </div>
        <div className="mt-1 h-10 w-full" style={solid} />
      </div>
    );
  }

  if (theme.hero === "tech") {
    return (
      <div className="grid grid-cols-2 items-center gap-2 px-3 py-3" style={{ backgroundColor: "var(--shop-secondary)" }}>
        <div>
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-1.5 py-0.5 text-[6.5px] text-white/80">
            موثوق
          </span>
          <p className="mt-1 font-display text-[13px] font-extrabold leading-tight text-white">{store.name || "اسم متجرك"}</p>
          <p className="line-clamp-1 text-[9px] text-white/60">{store.description || "وصف مختصر"}</p>
          <span className="mt-1 block h-3.5 w-12 rounded-sm" style={{ backgroundColor: "var(--shop-primary)" }} />
        </div>
        <div className="rounded-lg border border-white/15 bg-white/10 p-0.5">
          <div className="h-16 w-full rounded-md bg-white/20" />
        </div>
      </div>
    );
  }

  if (theme.hero === "market") {
    return (
      <div>
        <div className="flex items-center justify-between px-3 py-1.5" style={{ backgroundColor: "var(--shop-primary)" }}>
          <p className="text-[9px] font-bold text-white">{store.name || "اسم متجرك"}</p>
          <p className="text-[7px] text-white/85">{store.wilaya_name || "كل الولايات"}</p>
        </div>
        <div className="grid grid-cols-[1.3fr_1fr] gap-1.5 p-2">
          <div className="h-16 rounded-md" style={solid} />
          <div className="flex flex-col justify-center gap-1 rounded-md border border-[#dfe2e6] bg-white p-1.5">
            <span className="h-1 w-full rounded-full bg-[#dfe2e6]" />
            <span className="h-1.5 w-2/3 rounded-sm" style={{ backgroundColor: "var(--shop-primary)" }} />
          </div>
        </div>
      </div>
    );
  }

  if (theme.hero === "mosaic") {
    return (
      <div className="grid grid-cols-3 gap-1 p-2">
        <div
          className="col-span-2 row-span-2 flex flex-col justify-between rounded-xl p-2"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          <span className="h-1 w-5 rounded-full bg-white/40" />
          <p className="font-display text-[13px] font-extrabold leading-tight text-white">{store.name || "اسم متجرك"}</p>
          <span className="h-3.5 w-10 rounded-full bg-white" />
        </div>
        <div className="h-10 rounded-xl" style={solid} />
        <div className="h-10 rounded-xl" style={{ backgroundColor: "var(--shop-secondary)" }} />
      </div>
    );
  }

  return (
    <div className="relative h-24 w-full overflow-hidden sm:h-28">
      {store.banner_url ? (
        <Image src={store.banner_url} alt={store.name} className="h-full w-full object-cover opacity-90" />
      ) : (
        <div className="h-full w-full" style={solid} />
      )}
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/55 to-transparent p-3">
        <p className="font-display text-sm font-bold text-white drop-shadow">{store.name || "اسم متجرك"}</p>
        <p className="line-clamp-1 text-[10px] text-white/85">{store.description || "وصف مختصر لمتجرك"}</p>
      </div>
    </div>
  );
}

export default function StorePreview({ store, theme, products = [], compact = false }) {
  const previewProducts = products.slice(0, compact ? 2 : 4);
  const centered = theme.header === "centered";
  const look = lookFor(theme);
  const t = storeT(store);
  const shape = theme.headerShape || "auto";
  const floating = shape === "floating";
  const minimal = shape === "minimal";
  const glass = shape === "glass" || shape === "auto";
  const headerBg = minimal
    ? "transparent"
    : floating
      ? "var(--shop-header-bg)"
      : glass
        ? "color-mix(in srgb, var(--shop-header-bg) 90%, transparent)"
        : "var(--shop-header-bg)";

  return (
    <div className="overflow-hidden rounded-2xl border border-border" style={themeStyle(theme)} dir="rtl">
      {store.announcement_enabled && store.announcement_text ? (
        <div
          className="px-4 py-1 text-center text-[9.5px] font-semibold text-white"
          style={{ backgroundColor: "var(--shop-secondary)" }}
        >
          {store.announcement_text}
        </div>
      ) : null}
      <header
        className={cn(
          "px-4 py-3",
          floating ? "mx-2 mt-2 rounded-xl border border-black/[0.07]" : "border-b border-black/5",
          minimal && "border-b-0",
        )}
        style={{ backgroundColor: headerBg, color: "var(--shop-header-text)" }}
      >
        <div className={cn("flex items-center justify-between gap-3", centered && "flex-col gap-2")}>
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/5 text-black/40">
              {store.logo_url ? (
                <Image src={store.logo_url} alt={store.name} className="h-full w-full object-cover" />
              ) : (
                <ShoppingBag className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[color:var(--shop-header-text)]">
                {store.name || "اسم متجرك"}
              </p>
              <p className="truncate text-[10px] text-[color:var(--shop-header-text)] opacity-60">
                {store.wilaya_name || store.phone || "متجرك"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="hidden items-center gap-1 rounded-full px-2 py-1 text-[color:var(--shop-header-text)] opacity-75 sm:flex">
              <Truck className="h-3.5 w-3.5" /> تتبع
            </span>
            {theme?.checkout === "direct" ? null : (
              <span
                className={cn("flex items-center gap-1 px-2.5 py-1.5 font-semibold text-white", look.chip)}
                style={{ backgroundColor: "var(--shop-primary)" }}
              >
                <ShoppingCart className="h-3.5 w-3.5" /> {t("cart")}
              </span>
            )}
          </div>
        </div>
      </header>

      <PreviewHero store={store} theme={theme} />

      <div className="grid grid-cols-3 gap-1 px-3 py-2">
        {[t("trust_delivery"), t("trust_cod"), t("trust_inspection")].map((label) => (
          <span key={label} className={cn("truncate bg-white px-1.5 py-1 text-center text-[8px] text-black/50", look.card)}>
            {label}
          </span>
        ))}
      </div>

      <div className="px-3 pb-3">
        <div className="mb-2 flex items-end justify-between gap-2">
          <div>
            <p className={cn("text-[8px] font-bold uppercase tracking-[0.24em]", look.muted)}>{t("featured")}</p>
            <p className="font-display text-[13px] font-bold text-black/80">{t("our_products")}</p>
          </div>
          <span className="text-[9px] text-black/40">معاينة مباشرة</span>
        </div>

        {previewProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/15 py-10 text-center text-[11px] text-black/40">
            ستظهر منتجاتك هنا بعد إضافتها.
          </div>
        ) : (
          <div className={compact ? "grid grid-cols-2 gap-2" : gridClassFor(theme)}>
            {previewProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                storeSlug={store.slug}
                theme={theme}
                layout={theme.layout}
                interactive={false}
                onAdd={() => {}}
              />
            ))}
          </div>
        )}
      </div>

      <div
        className="mt-2 px-4 py-3"
        style={{ backgroundColor: "var(--shop-footer-bg)", color: "var(--shop-footer-text)" }}
      >
        <div
          className={cn(
            "flex gap-2",
            theme.footerShape === "centered"
              ? "flex-col items-center text-center"
              : "items-center justify-between",
          )}
        >
          <p className="font-display text-[11px] font-bold">{store.name || "اسم متجرك"}</p>
          <p
            className="text-[8px]"
            style={{ color: "color-mix(in srgb, var(--shop-footer-text) 65%, transparent)" }}
          >
            {theme.footerShape === "minimal" ? "حقوق المتجر" : "تواصل · سياسات · تتبع"}
          </p>
        </div>
      </div>
    </div>
  );
}