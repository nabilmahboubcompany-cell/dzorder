import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { PageHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/integrations")({
  component: IntegrationsLayout,
});

const TABS = [
  { to: "/integrations", label: "Webhooks والشركات" },
  { to: "/integrations/log", label: "سجل التكاملات" },
  { to: "/integrations/api", label: "واجهة API" },
  { to: "/integrations/sheets", label: "Google Sheets" },
];

function IntegrationsLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="space-y-5">
      <PageHeader
        title="التكاملات"
        description="اربط متجرك بأنظمتك الخارجية، راقب كل محاولة، وأعد المحاولة عند الفشل"
      />
      <nav className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1">
        {TABS.map((tab) => {
          const active = pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                "whitespace-nowrap rounded-md px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-paper-2 hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <Outlet />
    </div>
  );
}