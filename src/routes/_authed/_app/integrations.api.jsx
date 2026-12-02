import { createFileRoute } from "@tanstack/react-router";
import ApiKeysPanel from "@/components/integrations/ApiKeysPanel";
import ApiLogTable from "@/components/integrations/ApiLogTable";

export const Route = createFileRoute("/_authed/_app/integrations/api")({
  component: IntegrationsApiPage,
});

function IntegrationsApiPage() {
  return (
    <div className="space-y-4">
      <ApiKeysPanel />
      <ApiLogTable />
    </div>
  );
}