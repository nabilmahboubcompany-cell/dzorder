import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Phone, Truck } from "lucide-react";
import { getOrderConfirmation } from "@/lib/public-fns";
import { formatMoney } from "@/lib/constants";

// خطوة الشكر: ملخص الطلب الذي أنتجه المسار.
export default function FunnelThankYou({ data, orderToken }) {
  const fetchOrder = useServerFn(getOrderConfirmation);
  const { data: order, isLoading } = useQuery({
    queryKey: ["funnel-order", orderToken],
    queryFn: () => fetchOrder({ data: { token: orderToken } }),
    enabled: !!orderToken,
  });

  if (!orderToken) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-foreground">شكراً لك</h1>
        <p className="mt-2 text-sm text-muted-foreground">سنتواصل معك لتأكيد الطلب.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container-page grid min-h-[40vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <p className="text-sm text-muted-foreground">تعذر عرض ملخص الطلب، لكن طلبك محفوظ.</p>
      </div>
    );
  }

  return (
    <div className="container-page max-w-xl py-10 sm:py-14">
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-[clamp(1.5rem,1.2rem+1.4vw,2rem)] font-extrabold text-foreground">
          تم استلام طلبك
        </h1>
        <p className="num mt-1.5 text-sm text-muted-foreground">رقم الطلب {order.order_number}</p>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-4">
        <p className="text-[13px] font-bold text-foreground">ملخص الطلب</p>
        <div className="mt-3 space-y-2">
          {order.items.map((item, index) => (
            <div key={index} className="flex items-center justify-between gap-3 text-[12.5px]">
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {item.name}
                {item.quantity > 1 ? ` ×${item.quantity}` : ""}
              </span>
              <span className="num font-semibold text-foreground">{formatMoney(item.line_total)}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-[12.5px]">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>التوصيل</span>
            <span className="num">{formatMoney(order.delivery_fee)}</span>
          </div>
          <div className="flex items-center justify-between text-[14px] font-bold text-foreground">
            <span>الإجمالي</span>
            <span className="num">{formatMoney(order.total)}</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3 text-[11.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5" />
            {order.store_name || "المتجر"}
          </span>
          {order.store_phone ? (
            <a href={`tel:${order.store_phone}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
              <Phone className="h-3.5 w-3.5" />
              <span dir="ltr">{order.store_phone}</span>
            </a>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-center text-[12px] text-muted-foreground">
        سيتصل بك فريق {order.store_name || "المتجر"} لتأكيد العنوان قبل الشحن.
      </p>
    </div>
  );
}