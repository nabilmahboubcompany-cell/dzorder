import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  ClipboardCheck as ClipboardCheckIcon,
  CreditCard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeft,
  PanelLeftClose,
  Plus,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { LogoMark } from "@/components/brand/Logo";
import TrialBanner from "@/components/dashboard/TrialBanner";
import GlobalSearch from "@/components/dashboard/GlobalSearch";
import StoreMenu from "@/components/dashboard/StoreMenu";
import ThemeToggle from "@/components/dashboard/ThemeToggle";
import { MOBILE_TABS, NAV_GROUPS, canSeeNavItem, isActivePath } from "@/lib/dashboard-nav";
import { useAuth } from "@/lib/AuthContext";
import { useWorkspace } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const SIDEBAR_KEY = "dz:sidebar-collapsed";

function RailBrand({ store, caption, collapsed }) {
  return (
    <div className={cn("dz-brand-glow relative flex items-center gap-3 pb-5 pt-6", collapsed ? "justify-center" : "px-5")}>
      {store?.logo_url ? (
        <img
          src={store.logo_url}
          alt={store.name || "شعار المتجر"}
          className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
        />
      ) : (
        <LogoMark className="h-10 w-10 rounded-lg" />
      )}
      {collapsed ? null : (
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold leading-tight text-white">
            {store?.name || "متجري"}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-rail-muted">{caption}</p>
        </div>
      )}
    </div>
  );
}

function NavGroups({ pathname, unread, isAdmin, permissions, features, onNavigate, collapsed }) {
  const can = (item) => canSeeNavItem(item, { permissions, features });

  return (
    <nav className={cn("scrollbar-thin flex flex-1 flex-col overflow-y-auto pb-6 pt-1", collapsed ? "px-2" : "px-3")}>
      {NAV_GROUPS.map((group, index) => {
        const items = group.items.filter(can);
        if (!items.length) return null;
        return (
          <div key={group.label} className={index === 0 ? "" : collapsed ? "mt-3 border-t border-rail-3/60 pt-3" : "mt-6"}>
            {collapsed ? null : <p className="px-3 pb-2 text-[12px] font-medium text-rail-muted">{group.label}</p>}
            <div className="space-y-0.5">
              {items.map((item) => {
                const active = isActivePath(pathname, item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-label={item.label}
                    className={cn(
                      "relative flex h-10 items-center rounded-md text-[13px] transition-colors",
                      collapsed ? "justify-center px-0" : "gap-3 px-3",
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
                    {item.to === "/notifications" && unread > 0 ? (
                      collapsed ? (
                        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
                      ) : (
                        <span className="num rounded-full bg-primary px-1.5 py-0.5 text-[10.5px] font-semibold text-primary-foreground">
                          {unread}
                        </span>
                      )
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}

      {isAdmin ? (
        <div className="mt-6 border-t border-rail-3 pt-3">
          <Link
            to="/admin"
            onClick={onNavigate}
            title={collapsed ? "إدارة المنصة" : undefined}
            aria-label="إدارة المنصة"
            className={cn(
              "relative flex h-10 items-center rounded-md text-[13px] transition-colors",
              collapsed ? "justify-center px-0" : "gap-3 px-3",
              pathname.startsWith("/admin")
                ? "dz-nav-active font-semibold text-white"
                : "text-rail-muted hover:bg-white/[0.06] hover:text-white",
            )}
          >
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {collapsed ? null : "إدارة المنصة"}
          </Link>
        </div>
      ) : null}
    </nav>
  );
}

export function AppShell({ children }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const subscription = workspace?.subscription;
  const navigate = useNavigate();

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(SIDEBAR_KEY) === "1");
  }, []);

  const toggleSidebar = () => {
    setCollapsed((value) => {
      window.localStorage.setItem(SIDEBAR_KEY, value ? "0" : "1");
      return !value;
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const permissions = workspace?.access?.permissions || [];
  const can = (permission) => !permission || permissions.includes("*") || permissions.includes(permission);

  const searchItems = NAV_GROUPS.flatMap((group) =>
    group.items
      .filter((item) => canSeeNavItem(item, { permissions, features: workspace?.plan?.features }))
      .map((item) => ({ to: item.to, label: item.label, icon: item.icon, group: group.label })),
  );
  const searchActions = [
    ...(can("orders.write")
      ? [
          { to: "/orders/new", label: "تسجيل طلب جديد", icon: Plus, group: "إجراء" },
          { to: "/orders/confirm", label: "تأكيد الطلبيات", icon: ClipboardCheckIcon, group: "إجراء" },
        ]
      : []),
    { to: "/products/new", label: "إضافة منتج جديد", group: "إجراء" },
  ];

  const { data: unread = 0 } = useQuery({
    queryKey: ["notifications", "unread", store?.id, user?.email],
    queryFn: () =>
      base44.entities.Notification.count({
        store_id: store.id,
        is_read: false,
        $or: [
          { recipient_email: null },
          { recipient_email: "" },
          { recipient_email: user?.email || "__none__" },
        ],
      }),
    enabled: !!store?.id,
    refetchInterval: 60_000,
  });

  const currentLabel = (() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (isActivePath(pathname, item.to)) return item.label;
      }
    }
    if (pathname.startsWith("/admin")) return "إدارة المنصة";
    return "لوحة التحكم";
  })();

  const planCaption = store?.plan_name
    ? `خطة ${store.plan_name}`
    : subscription?.status === "trial"
      ? "فترة تجريبية"
      : "DzOrder";

  const logoutRow = (isCollapsed) => (
    <button
      type="button"
      onClick={() => logout()}
      title={isCollapsed ? "تسجيل الخروج" : undefined}
      aria-label="تسجيل الخروج"
      className={cn(
        "flex h-10 w-full items-center rounded-md text-[13px] text-rail-foreground transition-colors hover:bg-rail-2 hover:text-white",
        isCollapsed ? "justify-center px-0" : "gap-3 px-3",
      )}
    >
      <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} /> {isCollapsed ? null : "تسجيل الخروج"}
    </button>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "dz-rail-surface fixed inset-y-0 right-0 z-40 hidden flex-col transition-[width] duration-240 lg:flex",
          collapsed ? "w-[72px]" : "w-[264px]",
        )}
      >
        <RailBrand store={store} caption={planCaption} collapsed={collapsed} />
        <NavGroups
          pathname={pathname}
          unread={unread}
          isAdmin={user?.role === "admin"}
          permissions={permissions}
          features={workspace?.plan?.features}
          collapsed={collapsed}
        />
        <div className="border-t border-rail-3 p-3">{logoutRow(collapsed)}</div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="إغلاق"
            className="absolute inset-0 bg-rail/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside id="merchant-mobile-menu" role="dialog" aria-modal="true" aria-label="قائمة المتجر" className="dz-rail-surface absolute inset-y-0 right-0 flex w-[min(88vw,320px)] flex-col shadow-lift">
            <div className="flex items-start justify-between">
              <RailBrand store={store} caption={planCaption} />
              <button type="button" onClick={() => setOpen(false)} className="p-3 text-rail-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavGroups
              pathname={pathname}
              unread={unread}
              isAdmin={user?.role === "admin"}
              permissions={permissions}
              features={workspace?.plan?.features}
              onNavigate={() => setOpen(false)}
            />
            <div className="border-t border-rail-3 p-3">{logoutRow(false)}</div>
          </aside>
        </div>
      ) : null}

      <div className={cn("transition-[padding] duration-240", collapsed ? "lg:pr-[72px]" : "lg:pr-[264px]")}>
        <header className="dz-glass-bar sticky top-0 z-30 border-b border-border/70">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="grid h-10 w-10 place-items-center rounded-md text-foreground transition-colors hover:bg-paper-2 lg:hidden"
                aria-label="القائمة"
                aria-expanded={open}
                aria-controls="merchant-mobile-menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
                aria-pressed={collapsed}
                className="hidden h-10 w-10 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground lg:grid"
              >
                {collapsed ? <PanelLeft className="h-5 w-5" strokeWidth={1.75} /> : <PanelLeftClose className="h-5 w-5" strokeWidth={1.75} />}
              </button>
              <div className="min-w-0">
                {pathname === "/dashboard" ? (
                  <p className="truncate font-display text-[17px] font-medium text-foreground">
                    مرحباً،{" "}
                    <span className="font-semibold">{user?.full_name || user?.email || "بائع"}</span>
                  </p>
                ) : (
                  <p className="truncate font-display text-[17px] font-semibold text-foreground">{currentLabel}</p>
                )}
                <p className="mt-0.5 hidden truncate text-[11.5px] text-muted-foreground sm:block">
                  {store?.name || "متجري"}
                  {store?.wilaya_name ? ` · ${store.wilaya_name}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <GlobalSearch items={searchItems} actions={searchActions} />

              <StoreMenu store={store} caption={planCaption} canManage={can("store.manage")} />

              <ThemeToggle />

              <Link
                to="/notifications"
                className="relative grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"
                aria-label="الإشعارات"
              >
                <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
                {unread > 0 ? (
                  <span className="num absolute -right-0.5 -top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-primary px-1 text-[9.5px] font-bold leading-none text-primary-foreground ring-2 ring-background">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-full p-0.5 transition-colors hover:bg-paper-2"
                    aria-label="حسابي"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-rail text-[12px] font-semibold text-white">
                      {(user?.full_name || user?.email || "D").slice(0, 1).toUpperCase()}
                    </span>
                    <ChevronDown className="me-1 h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-lg border-border bg-popover">
                  <div className="px-2 py-2">
                    <p className="truncate text-[13px] font-semibold text-foreground">{user?.full_name || "بائع"}</p>
                    <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
                      {user?.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
                    <Settings className="me-2 h-4 w-4" /> الإعدادات
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/billing" })}>
                    <CreditCard className="me-2 h-4 w-4" /> الاشتراك والفواتير
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/support" })}>
                    <LifeBuoy className="me-2 h-4 w-4" /> الدعم
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
                    <LogOut className="me-2 h-4 w-4" /> تسجيل الخروج
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {can("orders.write") ? (
                <Link
                  to="/orders/new"
                  className="hidden h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-brand-600 sm:flex"
                >
                  <Plus className="h-4 w-4" /> طلب جديد
                </Link>
              ) : null}
            </div>
          </div>
        </header>

        <main className="dz-main-backdrop w-full px-4 py-6 pb-28 sm:px-8 sm:py-8 lg:pb-12">
          <TrialBanner subscription={subscription} isOwner={!!workspace?.access?.is_owner} />
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md lg:hidden">
        <div className="flex h-16 items-center justify-around px-1">
          {MOBILE_TABS.filter(can)
            .slice(0, 4)
            .map((tab) => {
              const active = isActivePath(pathname, tab.to);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={cn(
                    "flex flex-1 flex-col items-center gap-1 py-2 text-[11px]",
                    active ? "font-semibold text-foreground" : "text-muted-foreground",
                  )}
                >
                  <tab.icon className="h-5 w-5" strokeWidth={active ? 2 : 1.75} />
                  {tab.label}
                </Link>
              );
            })}

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
            المزيد
          </button>
        </div>
      </nav>
    </div>
  );
}