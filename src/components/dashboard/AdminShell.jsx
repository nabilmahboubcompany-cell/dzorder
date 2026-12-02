import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  Inbox,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Receipt,
  ScrollText,
  Settings,
  Store,
  X,
} from "lucide-react";
import { adminBadges } from "@/lib/admin-fns";
import { useAuth } from "@/lib/AuthContext";
import { LogoMark } from "@/components/brand/Logo";
import GlobalSearch from "@/components/dashboard/GlobalSearch";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const RAIL_KEY = "dz:admin-rail-collapsed";

// مجموعات القائمة الست المعتمدة في كل شاشات المنصة.
const GROUPS = [
  {
    label: "العمليات",
    items: [
      { to: "/admin", label: "نظرة عامة", icon: LayoutDashboard, exact: true },
      { to: "/admin/sellers", label: "البائعون", icon: Store },
      { to: "/admin/tickets", label: "تذاكر الدعم", icon: LifeBuoy, badge: "tickets" },
    ],
  },
  {
    label: "المتجر",
    items: [
      { to: "/admin/plans", label: "الباقات", icon: CreditCard },
      { to: "/admin/plan-requests", label: "طلبات مخصصة", icon: Inbox },
      { to: "/admin/content", label: "المحتوى", icon: MessageSquare },
    ],
  },
  {
    label: "النمو",
    items: [
      { to: "/admin/blueprint", label: "المخطط التنفيذي", icon: Layers },
      { to: "/admin/roadmap", label: "خارطة الطريق", icon: Map },
    ],
  },
  {
    label: "المال",
    items: [{ to: "/admin/payments", label: "المدفوعات", icon: Receipt, badge: "payments" }],
  },
  {
    label: "التحليلات",
    items: [{ to: "/admin/logs", label: "سجل العمليات", icon: ScrollText }],
  },
  {
    label: "الإعدادات",
    items: [{ to: "/admin/settings", label: "الإعدادات", icon: Settings }],
  },
];

const ALL_ITEMS = GROUPS.flatMap((group) => group.items);

const isActive = (pathname, item) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));

function Rail({ pathname, badges, collapsed, onNavigate }) {
  return (
    <nav className="scrollbar-thin flex flex-1 flex-col gap-5 overflow-y-auto px-2 pb-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          {collapsed ? (
            <span className="mx-auto mb-2 block h-px w-6 bg-rail-3" aria-hidden="true" />
          ) : (
            <p className="px-3 pb-2 text-[12px] font-medium text-rail-muted">{group.label}</p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              const count = item.badge ? badges?.[item.badge] || 0 : 0;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  onClick={onNavigate}
                  className={cn(
                    "relative flex h-10 items-center gap-3 rounded-md text-[13px] transition-colors",
                    collapsed ? "justify-center px-0" : "px-3",
                    active
                      ? "dz-nav-active font-semibold text-white"
                      : "text-rail-foreground hover:bg-white/[0.06] hover:text-white",
                  )}
                >
                  {active ? (
                    <span className="absolute inset-y-2 right-0 w-[3px] rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                  <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2 : 1.75} />
                  {collapsed ? null : <span className="flex-1 truncate">{item.label}</span>}
                  {count > 0 ? (
                    <span
                      className={cn(
                        "num rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground",
                        collapsed && "absolute right-1.5 top-1 px-1",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(RAIL_KEY) === "1");
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      window.localStorage.setItem(RAIL_KEY, value ? "0" : "1");
      return !value;
    });
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const fetchBadges = useServerFn(adminBadges);
  const { data: badges } = useQuery({
    queryKey: ["admin-badges"],
    queryFn: () => fetchBadges(),
    refetchInterval: 60000,
  });

  const current = ALL_ITEMS.find((item) => isActive(pathname, item)) || ALL_ITEMS[0];
  const alerts = (badges?.tickets || 0) + (badges?.payments || 0);

  const searchItems = ALL_ITEMS.map((item) => ({ to: item.to, label: item.label, icon: item.icon, group: "إدارة المنصة" }));

  const brand = (isCollapsed) => (
    <div className={cn("dz-brand-glow relative flex items-center gap-2.5 px-4 pb-4 pt-5", isCollapsed && "justify-center px-2")}>
      <LogoMark className="h-8 w-8 shrink-0 rounded-md" />
      {isCollapsed ? null : (
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold leading-tight text-white">DzOrder</p>
          <p className="mt-0.5 truncate text-[11px] text-rail-muted">إدارة المنصة</p>
        </div>
      )}
    </div>
  );

  const bottomActions = (isCollapsed) => (
    <div className={cn("space-y-0.5 border-t border-rail-3 p-2")}>
      <Link
        to="/dashboard"
        title={isCollapsed ? "لوحة البائع" : undefined}
        className={cn(
          "flex h-9 items-center gap-2.5 rounded-md text-[12.5px] text-rail-foreground transition-colors hover:bg-rail-2 hover:text-white",
          isCollapsed ? "justify-center px-0" : "px-3",
        )}
      >
        <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        {isCollapsed ? null : "لوحة البائع"}
      </Link>
      <button
        type="button"
        onClick={() => logout()}
        title={isCollapsed ? "تسجيل الخروج" : undefined}
        className={cn(
          "flex h-9 w-full items-center gap-2.5 rounded-md text-[12.5px] text-rail-foreground transition-colors hover:bg-rail-2 hover:text-white",
          isCollapsed ? "justify-center px-0" : "px-3",
        )}
      >
        <LogOut className="h-4 w-4" />
        {isCollapsed ? null : "تسجيل الخروج"}
      </button>
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
        className={cn(
          "hidden h-8 w-full items-center gap-1.5 rounded-md text-[12px] text-rail-muted transition-colors hover:bg-rail-2 hover:text-white md:flex",
          isCollapsed ? "justify-center px-0" : "px-3",
        )}
      >
        {collapsed ? <ChevronsLeft className="h-3.5 w-3.5" /> : <ChevronsRight className="h-3.5 w-3.5" />}
        {isCollapsed ? null : "طي القائمة"}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "dz-rail-surface fixed inset-y-0 right-0 z-40 hidden flex-col transition-[width] duration-240 md:flex",
          collapsed ? "w-[72px]" : "w-[264px]",
        )}
      >
        {brand(collapsed)}
        <Rail pathname={pathname} badges={badges} collapsed={collapsed} />
        {bottomActions(collapsed)}
      </aside>

      {mobileOpen ? (
        <div id="admin-mobile-menu" role="dialog" aria-modal="true" aria-label="قائمة إدارة المنصة" className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="إغلاق" className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="dz-rail-surface absolute inset-y-0 right-0 flex w-[min(88vw,300px)] flex-col shadow-lift">
            <div className="flex items-start justify-between">
              {brand(false)}
              <button type="button" onClick={() => setMobileOpen(false)} className="p-3 text-rail-muted" aria-label="إغلاق القائمة">
                <X className="h-5 w-5" />
              </button>
            </div>
            <Rail pathname={pathname} badges={badges} onNavigate={() => setMobileOpen(false)} />
            {bottomActions(false)}
          </aside>
        </div>
      ) : null}

      <div className={cn("transition-[padding] duration-240", collapsed ? "md:pr-[72px]" : "md:pr-[264px]")}>
        <header className="dz-glass-bar sticky top-0 z-30 border-b border-border/70">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="grid h-9 w-9 place-items-center rounded-md text-foreground transition-colors hover:bg-paper-2 md:hidden"
                aria-label="القائمة"
                aria-expanded={mobileOpen}
                aria-controls="admin-mobile-menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="hidden items-center gap-2 text-[13px] text-muted-foreground sm:flex">
                إدارة المنصة
                <span className="text-line-strong">/</span>
                <span className="font-semibold text-foreground">{current.label}</span>
              </span>
              <span className="text-[13px] font-semibold text-foreground sm:hidden">{current.label}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <GlobalSearch items={searchItems} actions={[]} />

              <Link
                to="/admin/tickets"
                className="relative grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"
                aria-label="التنبيهات"
              >
                <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
                {alerts > 0 ? (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
                ) : null}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-full p-0.5 transition-colors hover:bg-paper-2"
                    aria-label="حسابي"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-rail text-[12px] font-semibold text-white">
                      {(user?.full_name || user?.email || "A").slice(0, 1).toUpperCase()}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-lg border-border bg-popover">
                  <DropdownMenuLabel className="px-2 py-1.5">
                    <p className="truncate text-[13px] font-semibold text-foreground">{user?.full_name || "مدير المنصة"}</p>
                    <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
                      {user?.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/admin/settings" className="cursor-pointer">
                      <Settings className="me-2 h-4 w-4" /> الإعدادات
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="cursor-pointer">
                      <ArrowRight className="me-2 h-4 w-4 rtl:rotate-180" /> لوحة البائع
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
                    <LogOut className="me-2 h-4 w-4" /> تسجيل الخروج
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="dz-main-backdrop w-full px-4 py-6 pb-24 sm:px-6 md:pb-6">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-around">
          {[ALL_ITEMS[0], ALL_ITEMS[1], GROUPS[3].items[0], GROUPS[0].items[2]].map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px]",
                  active ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                <item.icon className="h-5 w-5" strokeWidth={active ? 2 : 1.75} />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] text-muted-foreground"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
            المزيد
          </button>
        </div>
      </nav>
    </div>
  );
}

/** هيكل تحميل بنفس أبعاد المحتوى الحقيقي — بلا دوّار في منتصف الشاشة. */
export function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="dz-rail-surface fixed inset-y-0 right-0 hidden w-[264px] md:block" />
      <div className="md:pr-[264px]">
        <div className="h-14 border-b border-border bg-card" />
        <div className="space-y-4 p-6">
          <div className="h-7 w-48 rounded-md shimmer" />
          <div className="h-4 w-72 rounded-md shimmer" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-[104px] rounded-lg border border-border bg-card shimmer" />
            ))}
          </div>
          <div className="h-64 rounded-lg border border-border bg-card shimmer" />
        </div>
      </div>
    </div>
  );
}