import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Panel } from "@/components/admin/kit";
import ModuleGrid from "@/components/admin/blueprint/ModuleGrid";
import DataModelTable from "@/components/admin/blueprint/DataModelTable";
import { ARCH_DECISIONS, ARCH_PRINCIPLES } from "@/lib/blueprint/architecture";

export const Route = createFileRoute("/_authed/admin/blueprint/architecture")({
  head: () => ({ meta: [{ title: "المعمارية والبيانات — DzOrder" }] }),
  component: ArchitecturePage,
});

function ArchitecturePage() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="المعمارية والبيانات"
        description="ثماني عشرة وحدة مترابطة، مصدر حقيقة واحد لكل بيانات، وترحيل لا يحذف شيئاً."
      />

      <Panel className="p-4">
        <p className="text-[11.5px] font-semibold text-muted-foreground">القواعد الحاكمة</p>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {ARCH_PRINCIPLES.map((rule) => (
            <li key={rule} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
              {rule}
            </li>
          ))}
        </ul>
      </Panel>

      <section>
        <h2 className="mb-2 font-display text-[19px] font-semibold text-foreground">الوحدات</h2>
        <p className="mb-3 text-[12.5px] text-muted-foreground">الكيانات المتقطعة بخط متقطع غير موجودة بعد.</p>
        <ModuleGrid />
      </section>

      <DataModelTable />

      <section>
        <h2 className="mb-2 font-display text-[19px] font-semibold text-foreground">قرارات معمارية</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {ARCH_DECISIONS.map((decision) => (
            <div key={decision.title} className="rounded-lg border border-border bg-card p-3.5">
              <p className="text-[12.5px] font-semibold text-foreground">{decision.title}</p>
              <p className="mt-1 text-[11.5px] leading-6 text-muted-foreground">{decision.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}