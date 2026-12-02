import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Panel } from "@/components/admin/kit";
import { AreaCard } from "@/components/admin/roadmap/AreaCard";
import { PhaseCard } from "@/components/admin/roadmap/PhaseCard";
import { RoadmapSummary } from "@/components/admin/roadmap/RoadmapSummary";
import { AREAS, METHOD_NOTE, PHASES } from "@/lib/roadmap";

export const Route = createFileRoute("/_authed/admin/roadmap")({
  head: () => ({ meta: [{ title: "خارطة طريق DzOrder — تحليل الفجوات والمراحل" }] }),
  component: RoadmapPage,
});

function RoadmapPage() {
  return (
    <div className="animate-fade-up">
      <AdminPageHeader
        title="خارطة طريق DzOrder"
        description="أين نقف مقابل CodPilot وConverty وTassyir، وما المراحل التي تكمل الفجوات."
      />

      <RoadmapSummary />

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[19px] font-semibold text-foreground">تحليل المجالات</h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">عشرة مجالات، ولكل واحد ما هو موجود وما ينقص ومرحلته.</p>
          </div>
        </div>
        <div className="grid gap-3">
          {AREAS.map((area) => (
            <AreaCard key={area.key} area={area} />
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-3">
          <h2 className="font-display text-[19px] font-semibold text-foreground">المراحل</h2>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            كل مرحلة تُنفّذ بنواتها الصغيرة، ولا تُوسَّع قبل تحقق معايير القبول.
          </p>
        </div>
        <div className="grid gap-3">
          {PHASES.map((phase) => (
            <PhaseCard key={phase.number} phase={phase} />
          ))}
        </div>
      </section>

      <Panel className="mt-8 px-5 py-4">
        <p className="text-[11.5px] font-semibold text-muted-foreground">ملاحظة منهجية</p>
        <p className="mt-1.5 text-[12.5px] leading-6 text-foreground/80">{METHOD_NOTE}</p>
      </Panel>
    </div>
  );
}