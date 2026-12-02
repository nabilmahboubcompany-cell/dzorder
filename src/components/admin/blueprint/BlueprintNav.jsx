import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/admin/blueprint", label: "نظرة عامة", exact: true },
  { to: "/admin/blueprint/matrix", label: "مصفوفة القدرات" },
  { to: "/admin/blueprint/audit", label: "تدقيق DzOrder" },
  { to: "/admin/blueprint/validation", label: "التحقق" },
  { to: "/admin/blueprint/architecture", label: "المعمارية والبيانات" },
  { to: "/admin/blueprint/integrations", label: "التكاملات" },
  { to: "/admin/blueprint/roadmap", label: "المراحل والمخاطر" },
];

export default function BlueprintNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="scrollbar-thin -mx-4 mb-6 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:px-0">
      <nav className="flex min-w-max items-center gap-1">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                "relative whitespace-nowrap px-3 py-2.5 text-[13px] transition-colors",
                active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {active ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" /> : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}