import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Kpi, KpiStrip, Panel } from "@/components/admin/kit";
import AuditCard from "@/components/admin/blueprint/AuditCard";
import { AUDIT, AUDIT_BASELINE, AUDIT_STATS } from "@/lib/blueprint/audit";

export const Route = createFileRoute("/_authed/admin/blueprint/audit")({
  head: () => ({ meta: [{ title: "تدقيق DzOrder الحالي" }] }),
  component: AuditPage,
});

function AuditPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="تدقيق DzOrder الحالي"
        description="ثماني عشرة وحدة، وحالة كل واحدة داخل الكود لا داخل الخطة. اضغط أي وحدة لرؤية الدليل."
      />

      <KpiStrip>
        <Kpi label="الكيانات" value={AUDIT_BASELINE.entities} hint="مخططات مقروءة" />
        <Kpi label="المسارات" value={AUDIT_BASELINE.routes} hint="واجهة بائع وعامة" />
        <Kpi label="وحدات الخادم" value={AUDIT_BASELINE.serverModules} hint="دوال ومسارات" />
        <Kpi label="اختبارات ناجحة" value={AUDIT_BASELINE.testsPassing} tone="emerald" hint={`${AUDIT_BASELINE.testFiles} ملفات`} />
        <Kpi label="البناء" value={AUDIT_BASELINE.build} tone="info" hint="إنتاجي" />
        <Kpi label="مكتمل" value={`${AUDIT_STATS.exists}/${AUDIT_STATS.total}`} hint="من الوحدات" />
      </KpiStrip>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[19px] font-semibold text-foreground">الوحدات</h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {AUDIT_STATS.partial} جزئي · {AUDIT_STATS.scaffold} هيكل · {AUDIT_STATS.missing} مفقود.
            </p>
          </div>
        </div>
        <div className="grid gap-2">
          {AUDIT.map((module) => (
            <AuditCard key={module.key} module={module} />
          ))}
        </div>
      </section>

      <Panel className="px-4 py-3.5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">ما لم يُفعل في التدقيق</p>
        <p className="mt-1.5 text-[12px] leading-6 text-foreground/75">
          لم تُنشأ أو تُعدّل أي سجلات، ولم يُغيّر أي مخطط. الوحدة تُصنّف «مكتمل» فقط إذا كانت شاشتها ووظيفتها الخلفية
          موجودتين. وجود كيان بلا منفّذ أو شاشة بلا بيانات حقيقية يُصنّف «هيكل».
        </p>
      </Panel>
    </div>
  );
}