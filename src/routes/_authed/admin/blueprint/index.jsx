import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Lock, Search } from "lucide-react";
import { Kpi, KpiStrip, Panel } from "@/components/admin/kit";
import { AUDIT_STATS } from "@/lib/blueprint/audit";
import { MATRIX_STATS } from "@/lib/blueprint/matrix";
import { PLATFORMS, RESEARCH_TAKEAWAYS } from "@/lib/blueprint/platforms";

export const Route = createFileRoute("/_authed/admin/blueprint/")({
  head: () => ({ meta: [{ title: "المخطط التنفيذي — الخلاصة" }] }),
  component: BlueprintOverview,
});

const SECTIONS = [
  { to: "/admin/blueprint/matrix", title: "مصفوفة القدرات", body: "27 قدرة × 5 منصات × حالة DzOrder، مع البيانات والوظائف والتكاملات المطلوبة." },
  { to: "/admin/blueprint/audit", title: "تدقيق DzOrder", body: "18 وحدة: ما هو موجود بالدليل، وما ينقص، وأين يعيش في الكود." },
  { to: "/admin/blueprint/validation", title: "التحقق", body: "فحص مستقل: 11 ادعاءً رقمياً، 11 خلية مصحّحة، و8 مخاطر معمارية مفتوحة." },
  { to: "/admin/blueprint/architecture", title: "المعمارية والبيانات", body: "الوحدات وعلاقاتها، خطة الكيانات، والترحيل غير المدمّر." },
  { to: "/admin/blueprint/integrations", title: "التكاملات", body: "ما هو موصول فعلاً، وما يحتاج اعتماداً، وكيف يُحمى كل تكامل." },
  { to: "/admin/blueprint/roadmap", title: "المراحل والمخاطر", body: "ثماني مراحل بمعايير قبول، ومخاطر وتكاليف ونتائج تحقق." },
];

function BlueprintOverview() {
  return (
    <div className="space-y-8">
      <div className="grid gap-3 lg:grid-cols-3">
        <Panel className="p-4">
          <p className="inline-flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <Search className="h-4 w-4 text-primary" /> ما فُحص
          </p>
          <p className="mt-1.5 text-[12px] leading-6 text-muted-foreground">
            خمس منصات مرجعية من صفحاتها العامة، و47 كياناً و88 مسار واجهة و157 دالة خادم في DzOrder.
          </p>
        </Panel>
        <Panel className="p-4">
          <p className="inline-flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <Lock className="h-4 w-4 text-primary" /> ما تغيّر
          </p>
          <p className="mt-1.5 text-[12px] leading-6 text-muted-foreground">
            الوثيقة نفسها قراءة فقط. الإصلاحات الوحيدة نُفّذت في مسار المخزون وعدّاد المبيعات، وكلٌّ منها موثّق هنا
            بدليله واختباره.
          </p>
        </Panel>
        <Panel className="p-4">
          <p className="inline-flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <BookOpen className="h-4 w-4 text-primary" /> كيف تُقرأ
          </p>
          <p className="mt-1.5 text-[12px] leading-6 text-muted-foreground">
            «معلن» يعني منشوراً على صفحة المنصة. «غير مؤكد» يعني لم نجده. «توصية» يعني اقتراحاً منّا.
          </p>
        </Panel>
      </div>

      <KpiStrip>
        <Kpi label="قدرات في المصفوفة" value={MATRIX_STATS.total} hint="مقارنة بخمس منصات" />
        <Kpi label="موجود في DzOrder" value={MATRIX_STATS.exists} tone="emerald" hint="مسنود بكود فعلي" />
        <Kpi label="جزئي" value={MATRIX_STATS.partial} tone="amber" hint="يحتاج إكمالاً" />
        <Kpi label="هيكل بلا تنفيذ" value={MATRIX_STATS.scaffold} hint="كيان أو محوّل غير مستخدم" />
        <Kpi label="مفقود" value={MATRIX_STATS.missing} tone="danger" hint="يحتاج بناءً جديداً" />
        <Kpi label="وحدات مكتملة" value={`${AUDIT_STATS.exists}/${AUDIT_STATS.total}`} tone="info" hint="من تدقيق الوحدات" />
      </KpiStrip>

      <section>
        <h2 className="font-display text-[19px] font-semibold text-foreground">الخلاصة في خمس نقاط</h2>
        <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
          {RESEARCH_TAKEAWAYS.map((item, index) => (
            <div key={item.title} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-start gap-2.5">
                <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[10.5px] font-bold text-accent-foreground">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-[12px] leading-6 text-muted-foreground">{item.body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-[19px] font-semibold text-foreground">المنصات المرجعية</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">كل ما هنا من صفحة عامة فُحصت فعلياً، وما لم يظهر لم نخترعه.</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORMS.map((platform) => (
            <div key={platform.id} className="flex flex-col rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-[14px] font-semibold text-foreground">{platform.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">{platform.country} · {platform.focus}</p>
                </div>
                <a
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  المصدر
                </a>
              </div>
              <p className="mt-2 text-[11.5px] leading-6 text-foreground/75">{platform.summary}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                <span className="chip-success rounded-full px-2 py-0.5 text-[10px]">{platform.documented.length} موثّق</span>
                <span className="chip-warning rounded-full px-2 py-0.5 text-[10px]">{platform.unverified.length} غير مؤكد</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-[19px] font-semibold text-foreground">أقسام الوثيقة</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {SECTIONS.map((section) => (
            <Link
              key={section.to}
              to={section.to}
              className="group flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-line-strong hover:bg-muted/30"
            >
              <div>
                <p className="text-[13px] font-semibold text-foreground">{section.title}</p>
                <p className="mt-1 text-[11.5px] leading-6 text-muted-foreground">{section.body}</p>
              </div>
              <ArrowLeft className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>

      <Panel className="px-4 py-3.5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">حدود هذه الوثيقة</p>
        <p className="mt-1.5 text-[12px] leading-6 text-foreground/75">
          ما لم يظهر على صفحة عامة صُنّف «غير مؤكد» ولا يُبنى عليه قرار. وما يظهر على صفحة منصة لا يعني أن كل باقة تحتويه.
          القدرات المالية والتشغيلية في DzOrder تبقى كما هي حتى تُعتمد مرحلة من هذه الخطة.
        </p>
      </Panel>
    </div>
  );
}