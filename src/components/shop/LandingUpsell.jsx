import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2, Plus } from "lucide-react";
import { formatMoney } from "@/lib/constants";

// شاشة ما بعد الطلب: الطلب محفوظ فعلاً، والعرض الإضافي خطوة اختيارية واحدة.
// kind: upsell (بعد الطلب) أو downsell (بعد رفض العرض الأول) — نفس الشكل بنصوص مختلفة.
const COPY = {
  upsell: {
    badge: "عرض خاص أضفناه لطلبك",
    skip: "لا شكراً، أكمل بدون العرض",
    note: "يُضاف إلى نفس الطلب، وتدفعه عند الاستلام.",
    title: "أضف",
  },
  downsell: {
    badge: "عرض أخير قبل أن نغلق الطلب",
    skip: "لا شكراً، أرسل طلبي كما هو",
    note: "عرض واحد فقط بهذا السعر، ويُضاف لنفس الطلب.",
    title: "بدل ذلك، خذ",
  },
};

const fmtClock = (seconds) => {
  const safe = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
};

export default function LandingUpsell({
  upsell,
  kind = "upsell",
  timerSeconds = 0,
  orderNumber,
  onAccept,
  onSkip,
  pending,
}) {
  const copy = COPY[kind] || COPY.upsell;
  const savings = Math.max(0, Number(upsell.compare_price) - Number(upsell.price));
  const [left, setLeft] = useState(Number(timerSeconds) || 0);

  // مهلة مؤقتة: عند انتهائها يُغلق العرض تلقائياً ويُنتقل إلى صفحة التأكيد.
  useEffect(() => {
    if (!timerSeconds) return undefined;
    const timer = setInterval(() => {
      setLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          onSkip?.();
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timerSeconds, onSkip]);

  return (
    <div
      id="landing-order"
      style={{ "--of-accent": "var(--shop-primary)", "--of-accent-soft": "var(--shop-primary-soft)" }}
      className="scroll-mt-24 rounded-[22px] border border-[#E7E1D9] bg-white p-5 sm:p-7 lg:shadow-[0_12px_40px_-28px_rgba(30,27,24,0.45)]"
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[15px] font-bold text-[#1E1B18]">تم استلام طلبك</p>
          {orderNumber ? (
            <p className="num text-[11.5px] text-[#6B645C]">رقم الطلب {orderNumber}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 rounded-[18px] border-2 border-dashed border-[var(--of-accent)] bg-[var(--of-accent-soft)] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-[var(--of-accent)]">{copy.badge}</p>
          {timerSeconds > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-bold text-[var(--of-accent)]">
              <Clock className="h-3 w-3" /> {fmtClock(left)}
            </span>
          ) : null}
        </div>

        <div className="mt-2.5 flex items-start gap-3">
          {upsell.image ? (
            <img src={upsell.image} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-extrabold leading-snug text-[#1E1B18]">
              {upsell.title || `${copy.title} ${upsell.name}`}
            </p>
            <p className="mt-1 text-[12.5px] text-[#6B645C]">{upsell.name}</p>
            <p className="mt-1.5 flex items-baseline gap-2">
              <b className="num text-[18px] font-extrabold text-[var(--of-accent)]">{formatMoney(upsell.price)}</b>
              {savings > 0 ? (
                <span className="num text-[12px] text-[#9A9188] line-through">{formatMoney(upsell.compare_price)}</span>
              ) : null}
            </p>
          </div>
        </div>

        {upsell.note ? (
          <p className="mt-2.5 text-[12px] leading-relaxed text-[#4C463F]">{upsell.note}</p>
        ) : null}

        <button
          type="button"
          onClick={onAccept}
          disabled={pending}
          className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--of-accent)] px-5 py-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {upsell.cta_text || "أضفه إلى طلبي"} — {formatMoney(upsell.price)}
        </button>
        <p className="mt-1.5 text-center text-[11px] text-[#6B645C]">{copy.note}</p>
      </div>

      <button
        type="button"
        onClick={onSkip}
        disabled={pending}
        className="mt-3 w-full py-2 text-center text-[12.5px] font-medium text-[#6B645C] underline-offset-4 hover:underline disabled:opacity-60"
      >
        {copy.skip}
      </button>
    </div>
  );
}