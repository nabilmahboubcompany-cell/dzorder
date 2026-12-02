import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Kpi, KpiStrip, Panel } from "@/components/admin/kit";
import ValidationSections from "@/components/admin/blueprint/ValidationSections";
import ClaimTable from "@/components/admin/blueprint/ClaimTable";
import EvidenceSources from "@/components/admin/blueprint/EvidenceSources";
import ModuleEvidenceTable from "@/components/admin/blueprint/ModuleEvidenceTable";
import TestCoverage from "@/components/admin/blueprint/TestCoverage";
import ArchFindings from "@/components/admin/blueprint/ArchFindings";
import { VALIDATION_DATE, VALIDATION_PRIORITIES, VALIDATION_STATS } from "@/lib/blueprint/validation";

export const Route = createFileRoute("/_authed/admin/blueprint/validation")({
  head: () => ({ meta: [{ title: "التحقق من الوثيقة — DzOrder" }] }),
  component: ValidationPage,
});

function Section({ title, hint, children }) {
  return (
    <section>
      <h2 className="font-display text-[19px] font-semibold text-foreground">{title}</h2>
      {hint ? <p className="mb-3 mt-1 text-[12.5px] text-muted-foreground">{hint}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

function ValidationPage() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="التحقق من الوثيقة"
        description={`فحص مستقل لكل قسم مقابل الكود والصفحات العامة. ${VALIDATION_DATE} — قراءة فقط.`}
      />

      <KpiStrip>
        <Kpi label="أقسام مفحوصة" value={`${VALIDATION_STATS.sections}/6`} tone="info" hint="كل قسم له حكم" />
        <Kpi label="ادعاءات رقمية" value={VALIDATION_STATS.claimsChecked} hint="مقابل الكود مباشرة" />
        <Kpi label="أرقام خاطئة" value={VALIDATION_STATS.claimsWrong} tone="danger" hint="صُحّحت في الوثيقة" />
        <Kpi label="خلايا مصحّحة" value={VALIDATION_STATS.cellsCorrected} tone="amber" hint="في المصفوفة" />
        <Kpi label="اختبارات ناجحة" value={VALIDATION_STATS.tests} tone="emerald" hint="9 ملفات، بلا فشل" />
        <Kpi label="تشغيل حي" value={VALIDATION_STATS.e2e} tone="emerald" hint="دورة الطلب موثقة" />
        <Kpi label="مخاطر مغلقة" value={`${VALIDATION_STATS.risksClosed}/${VALIDATION_STATS.risks}`} tone="info" hint="بعد إصلاح المخزون" />
      </KpiStrip>

      <Panel className="px-4 py-3.5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">الحكم النهائي</p>
        <p className="mt-1.5 text-[12px] leading-6 text-foreground/75">
          الوثيقة موجودة وكل أقسامها تعرض محتوى حقيقياً، والبحث الخارجي مسنود بصفحات فُحصت. صُحّحت أرقامها، ثم أُغلقت
          أربع مخاطر: ذرية خصم المخزون، علم الخصم، عدّاد المبيعات، وغياب اختبار دورة الطلب — كلها مغلقة بدليل،
          ودورة الطلب صارت محروسة تلقائياً في الحزمة. ما تبقّى مفتوحاً: SlickPay الإنتاجي، والطابور التسويقي بلا
          منفّذ دوري.
        </p>
      </Panel>

      <Section title="حالة كل قسم" hint="ستة أقسام: ثلاثة صُحّحت، وواحد أُغلق بعد إصلاحه، وواحد ما زالت له ثغرة، وواحد متحقق.">
        <ValidationSections />
      </Section>

      <Section title="الادعاءات الرقمية" hint="كل رقم في الوثيقة أُعيد حسابه من الكود، لا من الذاكرة.">
        <ClaimTable />
      </Section>

      <Section title="أدلة المنافسين" hint="لكل منصة رابط الصفحة والأقسام المفحوصة اليوم، وما لم يظهر بقي غير مؤكد.">
        <EvidenceSources />
      </Section>

      <Section title="تدقيق الوحدات الـ18" hint="لكل وحدة أثر مفتوح في الكود وحكم مطابقة.">
        <ModuleEvidenceTable />
      </Section>

      <Section title="الاختبارات والتغطية" hint="62 اختباراً ناجحاً في 9 ملفات، منها دورة طلب كاملة ومخاطر طابور التأكيد.">
        <TestCoverage />
      </Section>

      <Section title="مخاطر معمارية" hint="مرتبة بالأثر؛ الثلاثة التي كانت تفسد البيانات أُغلقت بدليل، والمغلق معلَّم.">
        <ArchFindings />
      </Section>

      <Section title="أولويات التصحيح" hint="بالترتيب: ما تبقّى بعد إغلاق المخزون وعدّاد المبيعات.">
        <Panel className="p-4">
          <ol className="space-y-2">
            {VALIDATION_PRIORITIES.map((item, index) => (
              <li key={item} className="flex gap-2.5 text-[12px] leading-6 text-foreground/80">
                <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[10.5px] font-bold text-accent-foreground">
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </Panel>
      </Section>
    </div>
  );
}