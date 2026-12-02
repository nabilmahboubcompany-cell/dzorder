import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import AssistantChat from "@/components/assistant/AssistantChat";

export const Route = createFileRoute("/_authed/_app/assistant")({
  component: AssistantPage,
});

function AssistantPage() {
  return (
    <div>
      <PageHeader
        title="المساعد الذكي"
        description="مساعد تشغيلي يقرأ بيانات متجرك ويجيبك عن الطلبات والمخزون والمالية"
      />
      <Panel className="mx-auto max-w-3xl">
        <PanelHeader title="محادثة" description="الإجابات مبنية على بيانات متجرك في آخر 30 يوماً" />
        <AssistantChat />
      </Panel>
    </div>
  );
}