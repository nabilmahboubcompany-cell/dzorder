import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, MessageCircle, Search, ShoppingBag, ShoppingCart, Truck } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Image } from "@/components/ui/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { lookFor, resolveStoreTheme } from "@/lib/storefront-theme";
import { storeT } from "@/lib/storefront-i18n";
import { cn } from "@/lib/utils";

export default function StoreHeader({ store }) {
  const { count } = useCart(store.slug);
  const theme = resolveStoreTheme(store);
  const t = storeT(store);
  const look = lookFor(theme);
  const centered = theme.header === "centered";
  const compact = theme.header === "compact";
  const direct = theme.checkout === "direct";

  // شكل الترويسة: صلبة، شفافة ضبابية، عائمة أو بلا خلفية — فوق ألوان العناصر.
  const shape = theme.headerShape || "auto";
  const floating = shape === "floating";
  const minimal = shape === "minimal";
  const glass = shape === "glass" || shape === "auto";
  const headerStyle =
    floating || minimal
      ? { color: "var(--shop-header-text)" }
      : glass
        ? {
            backgroundColor: "color-mix(in srgb, var(--shop-header-bg) 90%, transparent)",
            color: "var(--shop-header-text)",
          }
        : { backgroundColor: "var(--shop-header-bg)", color: "var(--shop-header-text)" };

  const cartLink = direct ? null : (
    <Link
      to="/shop/$slug/cart"
      params={{ slug: store.slug }}
      className={cn(
        "relative flex items-center gap-2 px-4 py-2 text-[11.5px] font-bold text-white transition-opacity hover:opacity-90",
        look.btn,
        look.boutique && "tracking-wide",
      )}
      style={{ backgroundColor: "var(--shop-primary)" }}
    >
      <ShoppingCart className="h-4 w-4" />
      <span className="hidden sm:inline">{t("cart")}</span>
      {count > 0 ? (
        <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[10.5px] font-extrabold text-black/80">
          {count}
        </span>
      ) : null}
    </Link>
  );

  const cartCompact = direct ? null : (
    <Link
      to="/shop/$slug/cart"
      params={{ slug: store.slug }}
      aria-label={t("cart")}
      className={cn("relative grid h-10 w-10 place-items-center text-white", look.btn)}
      style={{ backgroundColor: "var(--shop-primary)" }}
    >
      <ShoppingCart className="h-4 w-4" />
      {count > 0 ? (
        <span className="num absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-extrabold text-black/80">
          {count}
        </span>
      ) : null}
    </Link>
  );

  const customLinks = (store.nav_links || []).filter((link) => link?.label && link?.url);
  const policyLinks = [
    store.has_shipping_policy ? { label: t("shipping_policy"), to: "/shop/$slug/shipping" } : null,
    store.has_returns_policy ? { label: t("returns_policy"), to: "/shop/$slug/returns" } : null,
  ].filter(Boolean);
  const moreLabel = store.default_language === "fr" ? "Plus" : "المزيد";

  const moreMenu =
    customLinks.length || policyLinks.length ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex items-center gap-1 px-3 py-2 text-[12px] font-medium text-[color:var(--shop-header-text)] opacity-80 transition-opacity hover:opacity-100",
              look.chip,
            )}
          >
            {moreLabel}
            <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="text-[11px] font-semibold text-black/40">{store.name}</DropdownMenuLabel>
          {customLinks.map((link, index) => (
            <DropdownMenuItem key={`custom-${index}`} asChild>
              <a
                href={link.url}
                target={/^https?:\/\//i.test(link.url) ? "_blank" : undefined}
                rel="noreferrer noopener"
                className="cursor-pointer text-[12.5px]"
              >
                {link.label}
              </a>
            </DropdownMenuItem>
          ))}
          {policyLinks.length ? <DropdownMenuSeparator /> : null}
          {policyLinks.map((link) => (
            <DropdownMenuItem key={link.to} asChild>
              <Link to={link.to} params={{ slug: store.slug }} className="cursor-pointer text-[12.5px]">
                {link.label}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const brand = (
    <Link
      to="/shop/$slug"
      params={{ slug: store.slug }}
      className="flex min-w-0 flex-1 items-center gap-2.5 sm:flex-none"
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center overflow-hidden bg-black/[0.05] text-black/40",
          look.boutique ? "rounded-full" : compact ? "rounded-lg" : "rounded-xl",
        )}
      >
        {store.logo_url ? (
          <Image src={store.logo_url} alt={store.name} className="h-full w-full object-cover" />
        ) : (
          <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
        )}
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block truncate font-display text-[15.5px] font-bold leading-tight text-[color:var(--shop-header-text)] sm:text-[16px]",
            look.boutique && "tracking-[0.12em]",
            look.wocart && "tracking-tight",
          )}
        >
          {store.name}
        </span>
        {!compact ? (
          <span className="mt-0.5 block truncate text-[10.5px] text-[color:var(--shop-header-text)] opacity-60">
            {t("delivery_all_wilayas")}
          </span>
        ) : null}
      </span>
    </Link>
  );

  const navLinks = (
    <nav className="flex items-center gap-1 text-[12px] font-medium text-[color:var(--shop-header-text)] opacity-80 sm:gap-2">
      <Link
        to="/shop/$slug"
        params={{ slug: store.slug }}
        className={cn("px-3 py-2 transition-colors hover:bg-black/[0.04] hover:text-black/85", look.chip)}
      >
        {t("products")}
      </Link>
      <Link
        to="/shop/$slug/search"
        params={{ slug: store.slug }}
        aria-label={t("search")}
        className={cn("flex items-center gap-1.5 px-2.5 py-2 transition-colors hover:bg-black/[0.04] hover:text-black/85", look.chip)}
      >
        <Search className="h-4 w-4" strokeWidth={1.75} />
      </Link>
      <Link
        to="/shop/$slug/contact"
        params={{ slug: store.slug }}
        className={cn("hidden items-center gap-1.5 px-3 py-2 transition-colors hover:bg-black/[0.04] hover:text-black/85 md:flex", look.chip)}
      >
        <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
        <span>{t("contact_us")}</span>
      </Link>
      <Link
        to="/track"
        className={cn("flex items-center gap-1.5 px-3 py-2 transition-colors hover:bg-black/[0.04] hover:text-black/85", look.chip)}
      >
        <Truck className="h-4 w-4" strokeWidth={1.75} />
        <span className="hidden lg:inline">{t("track_order")}</span>
      </Link>
      {moreMenu}
      {cartLink}
    </nav>
  );

  const mobileSheet = (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={moreLabel}
          className={cn(
            "grid h-10 w-10 place-items-center border border-black/10 text-[color:var(--shop-header-text)] opacity-80 transition-opacity hover:opacity-100",
            look.chip,
          )}
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[290px] p-0">
        <SheetHeader className="border-b border-black/[0.07] px-4 py-3 text-right">
          <SheetTitle className="font-display text-[15px] text-black/85">{store.name}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col p-2 text-[13px] font-medium text-black/70">
          <Link to="/shop/$slug" params={{ slug: store.slug }} className="rounded-lg px-3 py-2.5 hover:bg-black/[0.04]">
            {t("products")}
          </Link>
          <Link to="/shop/$slug/search" params={{ slug: store.slug }} className="rounded-lg px-3 py-2.5 hover:bg-black/[0.04]">
            {t("search")}
          </Link>
          <Link to="/shop/$slug/contact" params={{ slug: store.slug }} className="rounded-lg px-3 py-2.5 hover:bg-black/[0.04]">
            {t("contact_us")}
          </Link>
          <Link to="/track" className="rounded-lg px-3 py-2.5 hover:bg-black/[0.04]">
            {t("track_order")}
          </Link>
          {customLinks.map((link, index) => (
            <a
              key={`mobile-custom-${index}`}
              href={link.url}
              target={/^https?:\/\//i.test(link.url) ? "_blank" : undefined}
              rel="noreferrer noopener"
              className="rounded-lg px-3 py-2.5 hover:bg-black/[0.04]"
            >
              {link.label}
            </a>
          ))}
          {policyLinks.length ? <div className="my-1.5 border-t border-black/[0.07]" /> : null}
          {policyLinks.map((link) => (
            <Link
              key={`mobile-${link.to}`}
              to={link.to}
              params={{ slug: store.slug }}
              className="rounded-lg px-3 py-2.5 text-[12.5px] text-black/55 hover:bg-black/[0.04]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );

  const shell = cn(
    "sticky top-0 z-30",
    glass && !minimal && !floating && "backdrop-blur",
    !minimal && !floating && "shadow-[0_1px_0_rgba(17,19,24,0.06)]",
    !minimal && !floating && (look.wocart ? "border-b-[2px] border-[#111318]" : "border-b border-black/[0.07]"),
    floating && "px-2 pt-2",
  );

  const announcement =
    store.announcement_enabled && store.announcement_text ? (
      <div className="text-center" style={{ backgroundColor: "var(--shop-secondary)" }}>
        <div className="container-page py-1.5 text-[11.5px] font-semibold text-white/90">{store.announcement_text}</div>
      </div>
    ) : null;

  const mobileActions = (
    <div className={cn("flex shrink-0 items-center gap-2", theme.navMode === "drawer" ? "" : "sm:hidden")}>
      {cartCompact}
      {mobileSheet}
    </div>
  );

  if (centered) {
    return (
      <header className={shell} style={headerStyle}>
        {announcement}
        <div
          className={cn(
            "container-page flex flex-col items-center gap-1.5 py-3",
            floating &&
              "my-2 rounded-2xl border border-black/[0.07] shadow-[0_14px_34px_-26px_rgba(17,19,24,0.6)]",
          )}
          style={floating ? { backgroundColor: "var(--shop-header-bg)" } : undefined}
        >
          <div className="flex w-full items-center justify-between gap-3">
            <span className="hidden text-[10.5px] uppercase tracking-[0.2em] text-[color:var(--shop-header-text)] opacity-60 sm:block">
              {t("delivery_all_wilayas")}
            </span>
            {brand}
            <div className="hidden sm:block">{cartLink}</div>
            {mobileActions}
          </div>
          <nav
            className={cn(
              "items-center gap-4 text-[11.5px] font-medium text-[color:var(--shop-header-text)] opacity-75",
              theme.navMode === "drawer" ? "hidden" : "hidden sm:flex",
            )}
          >
            <Link to="/shop/$slug" params={{ slug: store.slug }} className="hover:text-black/85">
              {t("products")}
            </Link>
            <Link to="/track" className="hover:text-black/85">
              {t("track_order")}
            </Link>
            <Link to="/shop/$slug/contact" params={{ slug: store.slug }} className="hover:text-black/85">
              {t("contact_us")}
            </Link>
            {moreMenu}
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className={shell} style={headerStyle}>
      {announcement}
      {theme.key === "professional_commerce" && !floating && !minimal ? (
        <div className="h-1 w-full" style={{ backgroundColor: "var(--shop-primary)" }} />
      ) : null}
      <div
        className={cn(
          "container-page flex items-center justify-between gap-3",
          compact ? "h-14" : look.boutique ? "h-[74px]" : "h-16",
          floating &&
            "mb-2 rounded-2xl border border-black/[0.07] shadow-[0_14px_34px_-26px_rgba(17,19,24,0.6)] px-3",
        )}
        style={floating ? { backgroundColor: "var(--shop-header-bg)" } : undefined}
      >
        {brand}
        {theme.navMode === "drawer" ? null : <div className="hidden sm:block">{navLinks}</div>}
        {mobileActions}
      </div>
    </header>
  );
}