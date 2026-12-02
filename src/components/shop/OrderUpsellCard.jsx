import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { applyOrderUpsell, getOrderUpsell } from "@/lib/funnel-fns";
import LandingUpsell from "@/components/shop/LandingUpsell";

// عرض بعد الطلب لأي طلب في المتجر: إضافة بنقرة واحدة، والرفض يمرّ إلى البديل الأخف.
export default function OrderUpsellCard({ token }) {
  const fetchUpsell = useServerFn(getOrderUpsell);
  const apply = useServerFn(applyOrderUpsell);
  const [stage, setStage] = useState("main");

  const { data } = useQuery({
    queryKey: ["order-upsell", token],
    queryFn: () => fetchUpsell({ data: { token } }),
    enabled: !!token,
  });

  const mutation = useMutation({
    mutationFn: (productId) => apply({ data: { token, product_id: productId } }),
    onSuccess: () => {
      toast.success("أُضيف العرض إلى طلبك، وتدفعه عند الاستلام");
      setStage("done");
    },
    onError: (error) => toast.error(error?.message || "تعذر إضافة العرض"),
  });

  if (!data) return null;

  if (data.applied || stage === "done") {
    return (
      <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-[12px] font-medium text-emerald-800">
        تمت إضافة العرض إلى طلبك بنجاح
      </div>
    );
  }

  const upsell = data.upsell;
  if (!upsell) return null;
  const offer = stage === "downsell" && upsell.downsell ? upsell.downsell : upsell;

  return (
    <div className="mt-3">
      <LandingUpsell
        upsell={{
          title: stage === "downsell" ? "عرض أخف يناسبك" : upsell.title,
          name: offer.name,
          image: offer.image,
          price: offer.price,
          compare_price: offer.compare_price,
          note: upsell.description,
          cta_text: "أضفه إلى طلبي",
        }}
        orderNumber={data.order_number}
        onAccept={() => mutation.mutate(offer.product_id)}
        onSkip={() => {
          if (stage !== "downsell" && upsell.downsell) {
            setStage("downsell");
            return;
          }
          setStage("done");
        }}
        pending={mutation.isPending}
      />
    </div>
  );
}