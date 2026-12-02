import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PRESETS = [
  { value: "today", label: "اليوم" },
  { value: "yesterday", label: "أمس" },
  { value: "7d", label: "7 أيام" },
  { value: "30d", label: "30 يوماً" },
  { value: "90d", label: "90 يوماً" },
  { value: "month", label: "هذا الشهر" },
  { value: "custom", label: "مخصص" },
];

export default function DateRangeFilter({ value, onChange, from, to, onFromChange, onToChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="scrollbar-thin flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md border border-border bg-paper-2 p-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.value)}
            className={cn(
              "h-8 shrink-0 rounded-[7px] px-3 text-[12px] font-medium transition-colors",
              value === preset.value
                ? "bg-rail text-white"
                : "text-muted-foreground hover:bg-card hover:text-foreground",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {value === "custom" ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
            aria-label="من تاريخ"
            className="h-9 w-[148px]"
          />
          <span className="text-xs text-muted-foreground">إلى</span>
          <Input
            type="date"
            value={to}
            onChange={(event) => onToChange(event.target.value)}
            aria-label="إلى تاريخ"
            className="h-9 w-[148px]"
          />
        </div>
      ) : null}
    </div>
  );
}