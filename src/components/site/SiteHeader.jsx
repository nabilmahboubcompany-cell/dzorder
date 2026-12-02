import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, LayoutTemplate, Menu, Plug, Sparkles, Workflow, X } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

const platformLinks = [
  { label: "كل المميزات", desc: "جولة كاملة في وحدات المنصة", to: "/features", icon: Sparkles },
  { label: "كيف يعمل", desc: "من الطلب حتى التحصيل", to: "/", hash: "how", icon: Workflow },
  { label: "القوالب", desc: "ستايلات متجر جاهزة", to: "/", hash: "templates", icon: LayoutTemplate },
  { label: "التكاملات", desc: "Shopify، YouCan، Sheets", to: "/", hash: "integrations", icon: Plug },
];

const navLinks = [
  { label: "الأسعار", to: "/pricing" },
  { label: "عرض مدى الحياة", to: "/lifetime" },
  { label: "المدونة", to: "/blog" },
  { label: "من نحن", to: "/about" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenu(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenu(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menu]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-navy-950/90 text-white backdrop-blur-xl transition-colors",
        scrolled ? "border-b border-white/10" : "border-b border-transparent",
      )}
    >
      <div className="container-page flex h-[72px] items-center justify-between gap-3">
        <Link to="/" className="shrink-0">
          <Logo tone="light" />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenu((value) => !value)}
              aria-expanded={menu}
              aria-haspopup="true"
              className={cn(
                "inline-flex items-center gap-1 rounded-[10px] px-3 py-2 text-[14.5px] font-medium transition-colors",
                menu ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
              )}
            >
              المنصة
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", menu && "rotate-180")} strokeWidth={2.4} />
            </button>

            {menu ? (
              <div className="absolute start-0 top-full z-50 mt-2 w-[420px] overflow-hidden rounded-xl border border-white/10 bg-navy-950/97 p-2 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl">
                {platformLinks.map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    hash={link.hash}
                    onClick={() => setMenu(false)}
                    className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.07]"
                  >
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-white/80">
                      <link.icon className="h-4 w-4" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-white">{link.label}</span>
                      <span className="mt-0.5 block text-[11.5px] text-white/50">{link.desc}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <Link
            to="/features"
            className="rounded-[10px] px-3 py-2 text-[14.5px] font-medium text-white/65 transition-colors hover:bg-white/5 hover:text-white"
          >
            المميزات
          </Link>

          {navLinks.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className="rounded-[10px] px-3 py-2 text-[14.5px] font-medium text-white/65 transition-colors hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            to="/login"
            className="px-3 py-2 text-[14.5px] font-medium text-white/65 transition-colors hover:text-white"
          >
            دخول
          </Link>
          <Link
            to="/register"
            className="group inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-600"
          >
            ابدأ مجاناً
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            to="/register"
            className="inline-flex h-9 items-center rounded-[10px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground sm:px-4 sm:text-[13px]"
          >
            ابدأ مجاناً
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="القائمة"
            aria-expanded={open}
            aria-controls="site-mobile-menu"
            className="grid h-10 w-10 place-items-center rounded-[10px] text-white hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="site-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الرئيسية"
          className="fixed inset-0 z-50 flex flex-col bg-navy-950 text-white lg:hidden"
        >
          <div className="container-page flex h-[72px] shrink-0 items-center justify-between">
            <Logo tone="light" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق"
              className="grid h-10 w-10 place-items-center rounded-[10px] text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="scrollbar-thin container-page flex-1 overflow-y-auto pb-6">
            <p className="pt-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/35">المنصة</p>
            <nav className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {platformLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  hash={link.hash}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-white/85">
                    <link.icon className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold text-white">{link.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-white/45">{link.desc}</span>
                  </span>
                </Link>
              ))}
            </nav>

            <p className="pt-6 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/35">المزيد</p>
            <nav className="mt-1 flex flex-col">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-b border-white/10 py-3.5 font-display text-[18px] font-semibold text-white"
                >
                  {link.label}
                  <ArrowLeft className="h-4 w-4 text-white/30" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="container-page flex shrink-0 gap-2 border-t border-white/10 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="flex h-11 flex-1 items-center justify-center rounded-[10px] border border-white/15 text-sm font-semibold text-white"
            >
              دخول
            </Link>
            <Link
              to="/register"
              onClick={() => setOpen(false)}
              className="flex h-11 flex-1 items-center justify-center rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground"
            >
              ابدأ مجاناً
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}