import { cn } from "@/lib/utils";
import { STEPS, stepForField } from "@/lib/product-wizard";

export default function ProductWizardNav({ step, onStep, errors = {} }) {
  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  const errorFields = Object.keys(errors || {});

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
        <span>
          الخطوة {step + 1} من {STEPS.length} — {STEPS[step]?.short}
        </span>
        <span className="num">{progress}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-3">
        <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
        {STEPS.map((item, index) => {
          const active = index === step;
          const hasError = errorFields.some((field) => stepForField(field) === index);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onStep(index)}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-paper-2 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "num grid h-4 w-4 place-items-center rounded-full text-[9.5px] font-bold",
                  active ? "bg-primary-foreground/25 text-primary-foreground" : "bg-paper-2 text-muted-foreground",
                )}
              >
                {index + 1}
              </span>
              {item.label}
              {hasError ? (
                <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-primary-foreground" : "bg-destructive")} />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}