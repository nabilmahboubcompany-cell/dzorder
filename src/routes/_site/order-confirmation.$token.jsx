import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { trackPixel } from "@/lib/pixels";
import { Package } from "lucide-react";
import { getOrderConfirmation } from "@/lib/public-fns";
import OrderUpsellCard from "@/components/shop/OrderUpsellCard";
import ThankYouHeader from "@/components/shop/ThankYouHeader";
import { formatMoney, paymentLabel, paymentStatusMeta } from "@/lib/constants";
import { storeDir, storeT } from "@/lib/storefront-i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/order-confirmation/$token")({
  loader: ({ params }) => getOrderConfirmation({ data: { token: params.token } }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { token } = Route.useParams();
  const order = Route.useLoaderData();
  const store = { default_language: order?.store_language };
  const t = storeT(store);

  // الشراء يُرسل من الخادم عند التأكيد فقط. هنا نرسله فقط إن كان الطلب مؤكداً
  // فعلاً عند فتح الصفحة، وبمعرّف الحدث نفسه لمنع الاحتساب المزدوج.
  useEffect(() => {
    const confirmed = ["confirmed", "preparing", "shipped", "in_transit", "delivered"].includes(order?.status);
    if (order && confirmed) {
      trackPixel(
        "Purchase",
        { value: order.total, currency: "DZD", content_ids: [], order_id: order.order_number },
        { eventID: order.order_id },
      );
    }
  }, [order?.order_number, order?.status]);

  if (!order) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">{t("order_not_found")}</h1>
        <Link to="/" className="mt-6 inline-flex rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
          {t("back_home")}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir={storeDir(store)}>
      <div className="container-page max-w-2xl py-8 sm:py-12">
        {/* Success header — يخصّصه التاجر من لوحة المتجر */}
        <ThankYouHeader order={order} t={t} />

        <OrderUpsellCard token={token} />

        {/* Receipt — يخفيها التاجر من إعداد صفحة الشكر */}
        {order.thank_you?.show_summary === false ? null : (
        <div className="mt-3 rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
            <p className="text-[12.5px] font-semibold text-foreground">{t("order_summary")}</p>
            <span className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-semibold", paymentStatusMeta(order.payment_status).tone)}>
              {paymentLabel(order.payment_method)}
            </span>
          </div>

          <div className="divide-y divide-border px-4 sm:px-5">
            {order.items.map((item, index) => (
              <div key={index} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  <Package className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <span className="truncate">
                    {item.name} {item.variant ? `(${item.variant})` : ""} × {item.quantity}
                  </span>
                </span>
                <span className="num shrink-0 font-semibold text-foreground">{formatMoney(item.line_total)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-border px-4 py-3.5 text-[12.5px] sm:px-5">
            {order.discount_total > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>
                  {t("discount")} {order.coupon_code ? `(${order.coupon_code})` : ""}
                </span>
                <span className="num">-{formatMoney(order.discount_total)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-muted-foreground">
              <span>{t("delivery_fee")}</span>
              <span className="num">{formatMoney(order.delivery_fee)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-[14px] font-bold text-foreground">
              <span>{t("total")}</span>
              <span className="num">{formatMoney(order.total)}</span>
            </div>
            {order.payment_method === "online" ? (
              <div className="flex justify-between pt-1 text-muted-foreground">
                <span>{t("payment_status")}</span>
                <span className="font-medium">{paymentStatusMeta(order.payment_status).label}</span>
              </div>
            ) : null}
          </div>
        </div>
        )}

        {order.payment_method === "online" && order.payment_status !== "paid" && order.payment_url ? (
          <a
            href={order.payment_url}
            className="mt-3 block rounded-md bg-primary px-5 py-3 text-center text-[13px] font-semibold text-primary-foreground hover:bg-brand-600"
          >
            {t("pay_now")}
          </a>
        ) : null}

        <div className="mt-3 rounded-lg border border-border bg-card px-4 py-3.5 sm:px-5">
          <p className="text-[12.5px] font-semibold text-foreground">{t("next_step")}</p>
          <p className="mt-1 text-[12px] leading-6 text-muted-foreground">
            {order.thank_you?.next_step_text ||
              (order.delivery_type === "office"
                ? `سنراسل طردك إلى مكتب ${order.office_name || "التوصيل"} في ${order.wilaya_name || "ولايتك"}، وسيتصل بك فريق المتجر لتأكيد الطلب قبل الإرسال.`
                : `سيتصل بك فريق المتجر لتأكيد الطلب، ثم نوصّله إلى ${order.wilaya_name || "ولايتك"} خلال 2 إلى 5 أيام عمل. الدفع عند الاستلام.`)}
          </p>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Link
            to="/track"
            className="flex items-center justify-center rounded-md bg-primary px-5 py-3 text-[13px] font-semibold text-primary-foreground hover:bg-brand-600"
          >
            {t("track_order")}
          </Link>
          <Link
            to="/shop/$slug"
            params={{ slug: order.store_slug }}
            className="flex items-center justify-center rounded-md border border-border bg-card px-5 py-3 text-[13px] font-semibold text-foreground hover:bg-paper-2"
          >
            {t("continue_shopping")}
          </Link>
          {order.store_whatsapp ? (
            <a
              href={`https://wa.me/${String(order.store_whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(
                `مرحباً، لدي سؤال حول طلبي ${order.order_number}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 py-3 text-[13px] font-semibold text-white hover:opacity-90"
            >
              واتساب المتجر
            </a>
          ) : null}
        </div>

        {order.store_phone ? (
          <p className="mt-4 text-center text-[11.5px] text-muted-foreground">
            {t("contact_us")}:{" "}
            <a href={`tel:${order.store_phone}`} className="font-semibold text-foreground hover:underline" dir="ltr">
              {order.store_phone}
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}