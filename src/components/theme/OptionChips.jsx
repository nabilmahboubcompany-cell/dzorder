import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// صف خيارات موحّد لكل ضبط التخصيص (شكل، تباعد، خط).
export default function OptionChips({ label, options, value, onChange, className }) {
  return (
    <div className={className}>
      <Label className="text-[11.5px] text-muted-foreground">{label}</Label>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
              value === option.value
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}