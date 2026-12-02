import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { applyOrderUpsell } from "@/lib/funnel-fns";
import LandingUpsell from "@/components/shop/LandingUpsell";

// خطوة العرض بعد الطلب: إضافة بنقرة واحدة، والرفض يمرّ إلى العرض الأخف.
export default function FunnelUpsellStep({ data, orderToken, onAccept, onReject }) {
  const step = data.current;
  const upsell = step.upsell;
  const apply = useServerFn(applyOrderUpsell);
  const [showDownsell, setShowDownsell] = useState(false);

  const mutation = useMutation({
    mutationFn: (productId) => apply({ data: { token: orderToken, product_id: productId } }),
    onSuccess: () => onAccept(),
    onError: (error) => {
      toast.error(error?.message || "تعذر إضافة العرض، وطلبك محفوظ كما هو");
      onReject();
    },
  });

  if (!upsell || !orderToken) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <p className="text-sm text-muted-foreground">لا يوجد عرض إضافي متاح حالياً.</p>
        <button
          type="button"
          onClick={onReject}
          className="mt-5 inline-flex rounded-full px-6 py-3 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          متابعة
        </button>
      </div>
    );
  }

  const offer = showDownsell && upsell.downsell ? upsell.downsell : upsell;

  return (
    <div className="container-page max-w-2xl py-8 sm:py-12">
      <LandingUpsell
        upsell={{
          title: showDownsell ? "عرض أخف يناسبك" : upsell.title,
          name: offer.name,
          image: offer.image,
          price: offer.price,
          compare_price: offer.compare_price,
          note: upsell.description,
          cta_text: step.cta_text || "أضفه إلى طلبي",
        }}
        onAccept={() => mutation.mutate(offer.product_id)}
        onSkip={() => {
          if (!showDownsell && upsell.downsell) {
            setShowDownsell(true);
            return;
          }
          onReject();
        }}
        pending={mutation.isPending}
      />
    </div>
  );
}