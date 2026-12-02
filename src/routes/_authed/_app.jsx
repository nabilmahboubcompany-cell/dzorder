import { useEffect } from "react";
import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { ShieldAlert, LockKeyhole, ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { AppPageSkeleton, AppRouteError } from "@/components/dashboard/AppRouteError";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/lib/AuthContext";
import { subscriptionBlocked } from "@/lib/subscription";

export const Route = createFileRoute("/_authed/_app")({
  component: AppLayout,
  errorComponent: AppRouteError,
});

function routeRequirement(pathname) {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/billing") return { permission: "store.manage" };
  if (path === "/pos") return { permissions: ["orders.write", "products.read"] };
  if (path === "/scanner") return { permission: "products.read" };
  if (path === "/barcodes") return { permission: "products.write" };
  if (path === "/orders/new") return { permissions: ["orders.write", "products.read"] };
  if (path === "/orders/confirm" || path === "/confirmation") return { permissions: ["orders.read", "orders.write"] };
  if (path === "/dashboard" || path === "/orders" || path.startsWith("/orders/")) return { permission: "orders.read" };
  if (path === "/products/new" || path === "/products/categories" || (path.startsWith("/products/") && path !== "/products/")) return { permission: "products.write" };
  if (path.startsWith("/products") || path.startsWith("/categories")) return { permission: "products.read" };
  if (path.startsWith("/customers")) return { permission: "customers.read" };
  if (path.startsWith("/inventory")) return { permission: "inventory.read" };
  if (path.startsWith("/integrations")) return { permission: "store.manage" };
  if (path.startsWith("/delivery")) return { permission: "delivery.read" };
  if (path.startsWith("/stats")) return { permissions: ["finance.read", "orders.read"] };
  if (path.startsWith("/finance")) return { permission: "finance.read" };
  if (path === "/team/performance") return { permission: "orders.read" };
  if (path.startsWith("/team")) return { permission: "team.read", feature: "team" };
  if (path.startsWith("/store")) return { permission: "store.manage" };
  if (path.startsWith("/theme") || path.startsWith("/studio") || path.startsWith("/page-templates")) return { permission: "store.manage", feature: "themes" };
  if (path.startsWith("/thank-you")) return { permission: "store.manage" };
  if (path.startsWith("/coupons")) return { permission: "products.write", feature: "coupons" };
  if (path.startsWith("/reviews")) return { permission: "products.write", feature: "reviews" };
  if (path.startsWith("/landing")) return { permission: "products.read", feature: "landing" };
  if (path.startsWith("/import")) return { permission: "imports.write", feature: "imports" };
  if (path.startsWith("/abandoned-carts")) return { permission: "orders.read", feature: "abandoned" };
  return null;
}

function AccessDenied({ featureBlocked, isOwner, logout }) {
  return (
    <div className="grid min-h-screen place-items-center bg-paper px-4" dir="rtl">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center shadow-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground">
          {featureBlocked ? <ArrowUpRight className="h-5 w-5" /> : <LockKeyhole className="h-5 w-5" />}
        </span>
        <h1 className="mt-4 font-display text-xl font-bold text-foreground">
          {featureBlocked ? "هذه الميزة غير مشمولة في باقتك" : "ما عندكش صلاحية للوصول لهذه الصفحة"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {featureBlocked
            ? "تقدر تشوف تفاصيل الباقات وتختار الخطة المناسبة لتفعيل هذه الميزة."
            : "مالك المتجر يقدر يضيف لك الصلاحية المناسبة من إعدادات الفريق."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {featureBlocked && isOwner ? (
            <Link to="/billing" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">عرض الباقات</Link>
          ) : null}
          <button type="button" onClick={() => logout()} className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground">تسجيل الخروج</button>
        </div>
      </div>
    </div>
  );
}

function AppLayout() {
  const { data, isLoading } = useWorkspace();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const suspended = !!data?.suspended;
  const needsOnboarding = !isLoading && !suspended && !data?.store;
  // The store owner must pick a plan once the trial is over (or the subscription ended).
  const needsActivation =
    !isLoading && !suspended && !!data?.store && !!data?.access?.is_owner && subscriptionBlocked(data?.subscription);

  useEffect(() => {
    if (needsOnboarding) navigate({ to: "/onboarding" });
  }, [needsOnboarding, navigate]);

  useEffect(() => {
    if (needsActivation && !["/billing", "/choose-plan"].includes(pathname)) navigate({ to: "/choose-plan" });
  }, [needsActivation, pathname, navigate]);

  const requirement = routeRequirement(pathname);
  const permissions = data?.access?.permissions || [];
  const hasPermission = !requirement || permissions.includes("*") || (requirement.permission ? permissions.includes(requirement.permission) : (requirement.permissions || []).every((permission) => permissions.includes(permission)));
  const features = data?.plan?.features;
  const hasFeature = !requirement?.feature || (Array.isArray(features) && features.includes(requirement.feature));
  const accessDenied = !isLoading && !!data?.store && !suspended && (!hasPermission || !hasFeature);

  if (suspended) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="t-h3 mt-4 text-foreground">تم إيقاف وصولك إلى هذا المتجر</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            أوقف مالك المتجر صلاحياتك. تواصل معه لإعادة التفعيل، أو سجّل الخروج.
          </p>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-5 rounded-md bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || needsOnboarding) {
    return (
      <div className="min-h-screen bg-background">
        <AppPageSkeleton />
      </div>
    );
  }

  if (accessDenied) {
    return <AccessDenied featureBlocked={!hasFeature} isOwner={!!data?.access?.is_owner} logout={logout} />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}