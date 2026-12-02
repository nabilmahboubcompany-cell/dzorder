import { Eye, Monitor } from "lucide-react";
import PageCanvas from "@/components/studio/PageCanvas";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { resolveStoreTheme } from "@/lib/storefront-theme";
import { stepTypeLabel } from "@/lib/conversion";

const NOTE = {
  checkout: "يظهر هنا فورم الدفع عند الاستلام مع العرض الإضافي، ويُحفظ الطلب داخل المسار.",
  upsell: "بعد إرسال الطلب يُقترح المنتج بنقرة واحدة، والرفض يمرّ إلى البديل الأخف إن وُجد.",
  thankyou: "ملخص الطلب ورقم التتبع، بدون أي إدخال إضافي من الزبون.",
};

// معاينة الخطوة المحددة كما ستظهر للزائر.
export default function FunnelPreview({ step, data }) {
  const theme = resolveStoreTheme(data.store);
  const products = (data.products || []).map((product) => ({
    ...product,
    images: product.image ? [product.image] : [],
  }));
  const sections = step?.theme_page_id ? data.pageDocuments?.[step.theme_page_id] || [] : [];
  const product = products.find((item) => item.id === step?.product_id) || null;

  return (
    <Panel className="sticky top-4">
      <PanelHeader
        title="معاينة الخطوة"
        description={step ? `${step.label || stepTypeLabel(step.type)}` : "اختر خطوة من القائمة"}
        action={
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Eye className="h-3.5 w-3.5" /> مباشر
          </span>
        }
      />

      <div className="p-3">
        {!step ? (
          <div className="grid min-h-[320px] place-items-center rounded-md border border-dashed border-line-strong text-center">
            <div>
              <Monitor className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2 text-[12px] text-muted-foreground">اختر خطوة لمعاينتها</p>
            </div>
          </div>
        ) : ["checkout", "upsell", "thankyou"].includes(step.type) ? (
          <div className="grid min-h-[320px] place-items-center rounded-md border border-dashed border-line-strong bg-paper-2 p-6 text-center">
            <div className="max-w-xs">
              <p className="text-[13px] font-semibold text-foreground">{stepTypeLabel(step.type)}</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{NOTE[step.type]}</p>
              {product ? <p className="mt-2 text-[11.5px] font-medium text-foreground">{product.name}</p> : null}
            </div>
          </div>
        ) : sections.length ? (
          <div className="max-h-[620px] overflow-y-auto rounded-md border border-border bg-white">
            <PageCanvas
              sections={sections}
              store={data.store}
              products={products}
              categories={[]}
              theme={theme}
              surface={step.type === "product" ? "product" : "landing"}
              ctx={{
                product,
                quantity: 1,
                setQuantity: () => {},
                unitPrice: product?.price || 0,
                anchor: "funnel-checkout",
              }}
            />
          </div>
        ) : (
          <div className="grid min-h-[320px] place-items-center rounded-md border border-dashed border-line-strong bg-paper-2 p-6 text-center">
            <p className="max-w-xs text-[11.5px] leading-relaxed text-muted-foreground">
              لا يوجد محتوى محفوظ لهذه الخطوة. اربطها بصفحة من محرر الصفحات لتظهر أقسامها هنا.
            </p>
          </div>
        )}
      </div>
    </Panel>
  );
}