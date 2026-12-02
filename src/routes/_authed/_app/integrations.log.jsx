import { createFileRoute } from "@tanstack/react-router";
import IntegrationLogTable from "@/components/integrations/IntegrationLogTable";

export const Route = createFileRoute("/_authed/_app/integrations/log")({
  component: IntegrationLogPage,
});

function IntegrationLogPage() {
  return <IntegrationLogTable />;
}