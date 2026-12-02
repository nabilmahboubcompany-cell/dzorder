import { Outlet, createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin/kit";
import BlueprintNav from "@/components/admin/blueprint/BlueprintNav";
import { RESEARCH_DATE } from "@/lib/blueprint/platforms";

export const Route = createFileRoute("/_authed/admin/blueprint")({
  head: () => ({ meta: [{ title: "المخطط التنفيذي — DzOrder" }] }),
  component: BlueprintLayout,
});

function BlueprintLayout() {
  return (
    <div className="animate-fade-up">
      <AdminPageHeader
        title="المخطط التنفيذي"
        description="بحث وتدقيق ومعمارية وخارطة تنفيذ لتحويل DzOrder إلى نظام تشغيل تجارة إلكترونية موحّد."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10.5px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            قراءة فقط · {RESEARCH_DATE}
          </span>
        }
      />
      <BlueprintNav />
      <Outlet />
    </div>
  );
}