import { CheckCircle2, Copy, Phone, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";

// ترويسة صفحة الشكر: تُبنى من إعداد التاجر (العنوان، الرسالة، الصورة، الزر)
// وتعود للنصوص الافتراضية إن لم يخصّص شيئاً. تُستعمل في المتجر وفي المعاينة.
export default function ThankYouHeader({ order, t = (key) => key }) {
  const config = order?.thank_you || null;
  const accent = order?.store_primary_color || "#111318";
  const title = config?.title || t("order_received");
  const message = config?.message || t("order_thanks").replace("{x}", order?.store_name || "");
  const showNumber = config ? config.show_order_number : true;
  const ctaLabel = config?.cta_label || "";
  const ctaUrl = config?.cta_url || "";

  return (
    <div className="rounded-lg border border-border bg-card px-5 py-7 text-center sm:px-8">
      <span
        className="mx-auto grid h-14 w-14 place-items-center rounded-full"
        style={{ background: `${accent}14`, color: accent }}
      >
        <CheckCircle2 className="h-7 w-7" strokeWidth={1.75} />
      </span>

      {config?.badge_text ? (
        <span
          className="mt-3 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ background: `${accent}12`, color: accent }}
        >
          {config.badge_text}
        </span>
      ) : null}

      <h1 className="mt-4 font-display text-2xl font-bold text-foreground">{title}</h1>
      <p className="mx-auto mt-2 max-w-sm whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
        {message}
      </p>

      {config?.image_url ? (
        <img
          src={config.image_url}
          alt=""
          className="mx-auto mt-4 h-40 w-full max-w-xs rounded-lg border border-border object-cover"
          loading="lazy"
        />
      ) : null}

      {showNumber && order?.order_number ? (
        <div className="mx-auto mt-5 max-w-xs rounded-md border border-dashed border-line-strong bg-paper-2 px-4 py-3">
          <p className="text-[11px] text-muted-foreground">{t("order_number")}</p>
          <div className="mt-1 flex items-center justify-center gap-2">
            <p className="num font-display text-lg font-extrabold tracking-wide text-foreground" dir="ltr">
              {order.order_number}
            </p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(order.order_number);
                toast.success("تم نسخ رقم الطلب");
              }}
              aria-label="نسخ رقم الطلب"
              className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-[10.5px] text-muted-foreground">{t("order_number_hint")}</p>
        </div>
      ) : null}

      {ctaLabel ? (
        ctaUrl ? (
          <a
            href={ctaUrl}
            className="mt-4 inline-flex items-center justify-center rounded-md px-5 py-2.5 text-[12.5px] font-semibold text-white"
            style={{ background: accent }}
          >
            {ctaLabel}
          </a>
        ) : (
          <span
            className="mt-4 inline-flex items-center justify-center rounded-md px-5 py-2.5 text-[12.5px] font-semibold text-white"
            style={{ background: accent }}
          >
            {ctaLabel}
          </span>
        )
      ) : null}

      <div className="mt-5 grid gap-2 text-start sm:grid-cols-3">
        {[
          { icon: Truck, title: t("trust_delivery"), sub: t("trust_delivery_sub") },
          { icon: ShieldCheck, title: t("trust_cod"), sub: t("trust_cod_sub") },
          { icon: Phone, title: t("contact_us"), sub: order?.store_phone || order?.store_name || "" },
        ].map((item) => (
          <div key={item.title} className="rounded-md border border-border bg-paper-2/60 px-3 py-2.5">
            <item.icon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
            <p className="mt-1.5 text-[11.5px] font-semibold text-foreground">{item.title}</p>
            <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted-foreground">{item.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}