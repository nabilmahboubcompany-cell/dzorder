import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Trial countdown shown to the store owner only. The trial length is fixed at
 * 7 days from store creation, so the bar always reflects a closed window.
 */
export default function TrialBanner({ subscription, isOwner }) {
  if (!isOwner || !subscription) return null;
  if (subscription.status !== "trial" || !subscription.trial_ends_at) return null;

  const end = new Date(subscription.trial_ends_at).getTime();
  const msLeft = end - Date.now();
  if (!Number.isFinite(end) || msLeft <= 0) return null;

  const daysLeft = Math.ceil(msLeft / DAY);
  const created = new Date(subscription.created_date || end - 7 * DAY).getTime();
  const totalMs = Number.isFinite(created) && end > created ? end - created : 7 * DAY;
  const progress = Math.min(100, Math.max(0, (msLeft / totalMs) * 100));

  return (
    <div className="mb-4 overflow-hidden rounded-lg bg-[#FBF0D9]">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <Sparkles className="h-4 w-4 shrink-0 text-[#B7791F]" strokeWidth={2} />
          <p className="text-[12.5px] leading-relaxed text-[#7A5214]">
            <span className="font-bold">{daysLeft}</span> {daysLeft === 1 ? "يوم متبقٍ" : "أيام متبقية"} في التجربة
            المجانية. بعد انتهائها تبقى الطلبات تصل لكن أرقام الزبائن تظهر مخفية حتى تختار خطة.
          </p>
        </div>

        <Link
          to="/choose-plan"
          className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-[#D9B26A] px-3.5 text-[12px] font-semibold text-[#7A5214] transition-colors hover:bg-[#F6E5C3]"
        >
          اختر خطتك
        </Link>
      </div>
      <div className="h-[3px] w-full bg-[#F2E2C2]">
        <div className="h-full bg-[#B7791F] transition-[width] duration-500" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}