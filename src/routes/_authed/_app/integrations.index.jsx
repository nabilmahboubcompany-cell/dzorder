import { createFileRoute } from "@tanstack/react-router";
import { Panel } from "@/components/dashboard/ui";
import CarrierConnections from "@/components/delivery/CarrierConnections";
import WebhookSettingsPanel from "@/components/integrations/WebhookSettingsPanel";
import WebhookDeliveries from "@/components/integrations/WebhookDeliveries";
import { useWorkspace } from "@/hooks/useWorkspace";

export const Route = createFileRoute("/_authed/_app/integrations/")({
  component: IntegrationsWebhooksPage,
});

function IntegrationsWebhooksPage() {
  const { data: workspace } = useWorkspace();
  const hasWebhooks = workspace?.plan?.features?.includes("webhooks") === true;

  return (
    <div className="space-y-5">
      {hasWebhooks ? (
        <>
          <WebhookSettingsPanel />
          <WebhookDeliveries />
        </>
      ) : (
        <Panel className="p-4">
          <p className="text-sm font-semibold">Webhooks غير مشمولة في باقتك الحالية</p>
          <p className="mt-1 text-xs text-muted-foreground">
            يمكنك ربط شركات التوصيل من الأسفل، وترقية باقتك لتفعيل Webhooks الصادرة.
          </p>
        </Panel>
      )}
      <CarrierConnections />
    </div>
  );
}