import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const Route = createFileRoute("/_site")({
  component: SiteLayout,
});

function SiteLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isStorefront =
    pathname.startsWith("/shop/") || pathname.startsWith("/offer/") || pathname.startsWith("/f/");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {isStorefront ? null : <SiteHeader />}
      <main className="flex-1">
        <Outlet />
      </main>
      {isStorefront ? null : <SiteFooter />}
    </div>
  );
}