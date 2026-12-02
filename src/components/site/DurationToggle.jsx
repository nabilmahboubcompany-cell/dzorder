import { DURATIONS } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Monthly / 3 / 6 / 12 months switch with the prepayment discount on each option. */
export default function DurationToggle({ value = 1, onChange, tone = "light", className }) {
  const dark = tone === "dark";
  return (
    <div
      role="group"
      aria-label="مدة الدفع"
      className={cn(
        "inline-flex flex-wrap gap-1 rounded-xl border p-1",
        dark ? "border-white/10 bg-white/[0.04]" : "border-border bg-card",
        className,
      )}
    >
      {DURATIONS.map((duration) => {
        const active = Number(value) === duration.months;
        return (
          <button
            key={duration.months}
            type="button"
            onClick={() => onChange?.(duration.months)}
            aria-pressed={active}
            className={cn(
              "rounded-lg px-3 py-2 text-[12px] font-semibold transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : dark
                  ? "text-rail-muted hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {duration.label}
            {duration.discount > 0 ? (
              <span className={cn("ms-1 text-[10px] font-bold", active ? "text-white/85" : "text-primary")}>
                −{duration.discount}%
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}