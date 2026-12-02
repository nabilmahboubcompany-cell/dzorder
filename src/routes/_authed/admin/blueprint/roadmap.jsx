import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Panel } from "@/components/admin/kit";
import PhaseList from "@/components/admin/blueprint/PhaseList";
import RiskTable from "@/components/admin/blueprint/RiskTable";

export const Route = createFileRoute("/_authed/admin/blueprint/roadmap")({
  head: () => ({ meta: [{ title: "المراحل والمخاطر — DzOrder" }] }),
  component: RoadmapPage,
});

function RoadmapPage() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="المراحل والمخاطر"
        description="ثماني مراحل، كل واحدة تُقفل بمعايير قبول مكتوبة، ولا تُوسَّع قبل اجتيازها."
      />

      <Panel className="px-4 py-3.5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">قاعدة التنفيذ</p>
        <p className="mt-1.5 text-[12px] leading-6 text-foreground/75">
          لا تُفتح شاشة ميزة قبل أن تعمل وظيفتها الخلفية نهاية إلى نهاية. المرحلة الحالية هي P1: دورة الطلب والمخزون،
          لأنها الأساس الذي تعتمد عليه المالية والتسويق والأتمتة.
        </p>
      </Panel>

      <PhaseList />
      <RiskTable />
    </div>
  );
}