import { createFileRoute } from "@tanstack/react-router";
import { AdminPageHeader, Panel } from "@/components/admin/kit";
import MatrixTable from "@/components/admin/blueprint/MatrixTable";
import { DZ_STATUS, MATRIX_STATS } from "@/lib/blueprint/matrix";

export const Route = createFileRoute("/_authed/admin/blueprint/matrix")({
  head: () => ({ meta: [{ title: "مصفوفة القدرات — DzOrder" }] }),
  component: MatrixPage,
});

function MatrixPage() {
  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="مصفوفة القدرات"
        description="كل قدرة، ما تنشره المنصات الخمس، وما يملكه DzOrder فعلاً، وما تحتاجه لتصبح حقيقية."
      />

      <div className="flex flex-wrap gap-2">
        {Object.entries(DZ_STATUS).map(([key, value]) => (
          <span key={key} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground">
            <span className={`h-1.5 w-1.5 rounded-full ${value.tone === "emerald" ? "bg-primary" : value.tone === "amber" ? "bg-chart-3" : value.tone === "danger" ? "bg-destructive" : "bg-muted-foreground/50"}`} />
            {value.label}
          </span>
        ))}
        <span className="num rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground">
          {MATRIX_STATS.total} قدرة
        </span>
      </div>

      <MatrixTable />

      <Panel className="px-4 py-3.5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">كيف تُقرأ المصفوفة</p>
        <p className="mt-1.5 text-[12px] leading-6 text-foreground/75">
          «معلن» تعني أن المنصة ذكرت القدرة نصاً على صفحة عامة، ولا تعني أنها متاحة في كل باقة أو مكتملة.
          «جزئي» تعني أن جزءاً منها فقط ظاهر علناً. «غير مؤكد» تعني أننا لم نجدها ولم نستنتج وجودها.
          عمود DzOrder مبني على الكود لا على الخطة، وكل صف قابل للتوسيع لعرض التفاصيل والأدلة.
        </p>
      </Panel>
    </div>
  );
}