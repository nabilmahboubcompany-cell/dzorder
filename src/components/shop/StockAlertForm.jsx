import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { requestStockAlert } from "@/lib/stock-alerts-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// «أعلمني عند التوفر»: الزبون يترك رقمه ليصله إشعار عند رجوع المخزون.
export default function StockAlertForm({ store, product, variant }) {
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const request = useServerFn(requestStockAlert);

  const mutation = useMutation({
    mutationFn: () =>
      request({
        data: {
          slug: store.slug,
          product_id: product.id,
          variant_id: variant?.id || "",
          variant_label: [variant?.size, variant?.color].filter(Boolean).join(" / "),
          phone,
        },
      }),
    onSuccess: () => setSent(true),
    onError: (error) => toast.error(error?.message || "تعذر تسجيل الطلب"),
  });

  if (sent) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p className="text-[12px] leading-relaxed text-emerald-800">
          سجّلنا رقمك. سنبلغك أول ما يرجع المنتج للمخزون.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-black/10 bg-white p-3">
      <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-black/80">
        <BellRing className="h-4 w-4" style={{ color: "var(--shop-primary)" }} /> أعلمني عند التوفر
      </p>
      <p className="mt-0.5 text-[11px] leading-relaxed text-black/50">
        المنتج نافد حالياً — اترك رقمك وسنبلغك عند رجوعه.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (String(phone).trim().length < 8) {
            toast.error("أدخل رقم هاتف صحيح");
            return;
          }
          mutation.mutate();
        }}
        className="mt-2 flex gap-2"
      >
        <Input
          dir="ltr"
          value={phone}
          maxLength={20}
          placeholder="0555000000"
          onChange={(event) => setPhone(event.target.value)}
          className="h-9"
        />
        <Button
          type="submit"
          disabled={mutation.isPending}
          className="h-9 shrink-0 px-4 text-[12px] font-bold text-white hover:opacity-90"
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "أعلمني"}
        </Button>
      </form>
    </div>
  );
}