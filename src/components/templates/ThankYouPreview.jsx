import { Smartphone } from "lucide-react";
import ThankYouHeader from "@/components/shop/ThankYouHeader";

// معاينة صفحة الشكر داخل لوحة التاجر: نفس الترويسة التي يراها الزبون.
export default function ThankYouPreview({ storeName, config, template }) {
  const order = {
    thank_you: config,
    order_number: "DZ-10241",
    store_name: storeName,
    store_phone: "",
    store_primary_color: config?.accent || "",
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white">
      <div className="flex items-center justify-between border-b border-border bg-paper-2 px-3 py-1.5">
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Smartphone className="h-3.5 w-3.5" /> صفحة الشكر{template ? ` · ${template}` : ""}
        </span>
        <span className="text-[10px] text-muted-foreground">ما يراه الزبون بعد الطلب</span>
      </div>
      <div className="bg-background p-3">
        <ThankYouHeader order={order} t={(key) => LABELS[key] || key} />
      </div>
    </div>
  );
}

const LABELS = {
  order_received: "تم استلام طلبك",
  order_thanks: "شكراً لثقتك في {x}",
  order_number: "رقم الطلب",
  order_number_hint: "احتفظ بالرقم لمتابعة الطلب",
  trust_delivery: "توصيل سريع",
  trust_delivery_sub: "لكل الولايات",
  trust_cod: "الدفع عند الاستلام",
  trust_cod_sub: "تدفع بعد المعاينة",
  contact_us: "اتصل بنا",
};