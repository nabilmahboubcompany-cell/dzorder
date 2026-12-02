import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import ProductStudySimulator from "@/components/finance/ProductStudySimulator";

export const Route = createFileRoute("/_authed/_app/product-study")({
  head: () => ({ meta: [{ title: "دراسة منتج — DzOrder" }] }),
  component: ProductStudyPage,
});

function ProductStudyPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="دراسة منتج"
        description="سعر البيع + تكلفة الإعلان + نسبة التوصيل المتوقعة ← ما يبقى لك لكل طلب موصّل ولكل يوم."
      />
      <Panel>
        <PanelHeader title="المحاكي" description="غيّر أي رقم وستتحدث النتيجة فوراً" />
        <div className="p-4">
          <ProductStudySimulator />
        </div>
      </Panel>
      <div className="dz-panel-3d rounded-lg border border-border bg-card p-4 text-[12px] leading-relaxed text-muted-foreground">
        <p className="mb-1 font-semibold text-foreground">كيف تُقرأ النتيجة</p>
        <p>
          «أقصى إعلان لكل طلب مؤكد» هو السقف الذي إن تجاوزته خسرت على كل طلب. تكلفة الإعلان تُقسم على نسبة التوصيل لأن
          الإعلان يشتري طلبات مؤكدة، والمال لا يعود إلا من الطلبات التي وصلت فعلاً. استخدم هذا الرقم كمقياس عند إيقاف
          الحملات الخاسرة.
        </p>
      </div>
    </div>
  );
}