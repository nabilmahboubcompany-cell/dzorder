import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// شريط تقدم الخطوات: الخطوة الحالية، المكتملة، والقادمة. الرجوع مسموح دائماً.
export default function FormStepsBar({ steps = [], current = 0, onSelect }) {
  if (steps.length < 2) return null;
  const progress = Math.round(((current + 1) / steps.length) * 100);

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-1.5">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const clickable = done && onSelect;
          return (
            <button
              key={index}
              type="button"
              onClick={clickable ? () => onSelect(index) : undefined}
              disabled={!clickable}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-2 py-1.5 text-start transition",
                active ? "bg-[var(--of-accent-soft)]" : "bg-transparent",
                clickable ? "cursor-pointer" : "cursor-default",
              )}
            >
              <span
                className={cn(
                  "num grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold",
                  done || active
                    ? "bg-[var(--of-accent)] text-[var(--of-on-accent)]"
                    : "bg-[#F1EDE7] text-[#9A9188]",
                )}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={cn(
                  "truncate text-[11.5px] font-medium",
                  active ? "text-[#1E1B18]" : "text-[#6B645C]",
                )}
              >
                {step.title}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1EDE7]">
        <div
          className="h-full rounded-full bg-[var(--of-accent)] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}