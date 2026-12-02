import { createFileRoute } from "@tanstack/react-router";
import SheetsPanel from "@/components/integrations/SheetsPanel";

export const Route = createFileRoute("/_authed/_app/integrations/sheets")({
  component: IntegrationsSheetsPage,
});

function IntegrationsSheetsPage() {
  return <SheetsPanel />;
}