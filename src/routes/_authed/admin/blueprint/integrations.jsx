import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Panel } from "@/components/admin/kit";
import IntegrationTable from "@/components/admin/blueprint/IntegrationTable";
import { INTEGRATION_RULES, INTEGRATIONS } from "@/lib/blueprint/integrations";

export const Route = createFileRoute("/_authed/admin/blueprint/integrations")({
  head: () => ({ meta: [{ title: "خريطة التكاملات — DzOrder" }] }),
  component: IntegrationsPage,
});

function IntegrationsPage() {
  const live = INTEGRATIONS.filter((row) => row.state === "live").length;
  const partial = INTEGRATIONS.filter((row) => row.state === "partial").length;
  const scaffold = INTEGRATIONS.filter((row) => row.state === "scaffold").length;
  const planned = INTEGRATIONS.filter((row) => row.state === "planned").length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="خريطة التكاملات"
        description="ما يعمل فعلاً اليوم، وما هو هيكل بلا مزود، وما يحتاج اعتماداً خارجياً قبل أن يُعلن."
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="p-4">
          <p className="text-[11.5px] text-muted-foreground">موصول ومُتحقق</p>
          <p className="num mt-2 font-display text-[26px] font-semibold text-primary">{live}</p>
        </Panel>
        <Panel className="p-4">
          <p className="text-[11.5px] text-muted-foreground">جزئي</p>
          <p className="num mt-2 font-display text-[26px] font-semibold text-chart-3">{partial}</p>
        </Panel>
        <Panel className="p-4">
          <p className="text-[11.5px] text-muted-foreground">هيكل بلا مزود</p>
          <p className="num mt-2 font-display text-[26px] font-semibold text-muted-foreground">{scaffold}</p>
        </Panel>
        <Panel className="p-4">
          <p className="text-[11.5px] text-muted-foreground">غير موصول</p>
          <p className="num mt-2 font-display text-[26px] font-semibold text-destructive">{planned}</p>
        </Panel>
      </div>

      <IntegrationTable />

      <Panel className="p-4">
        <p className="text-[11.5px] font-semibold text-muted-foreground">قواعد الأمان</p>
        <ul className="mt-2 space-y-1.5">
          {INTEGRATION_RULES.map((rule) => (
            <li key={rule} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
              {rule}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}