import { cn } from "@/lib/utils";

const TONES = {
  success: "bg-success-50 text-success-700 border-success-200",
  warning: "bg-warning-50 text-warning-800 border-warning-200",
  danger: "bg-danger-50 text-danger-700 border-danger-200",
  info: "bg-brand-50 text-brand-700 border-brand-200",
  neutral: "bg-neutral-100 text-neutral-700 border-neutral-200",
};

export default function StatusBadge({ tone = "neutral", children, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-semibold",
        TONES[tone] || TONES.neutral,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {children}
    </span>
  );
}