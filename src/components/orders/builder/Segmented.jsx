import { cn } from "@/lib/utils";

// Small segmented control used across the form builder.
export default function Segmented({ value, options, onChange, className }) {
  return (
    <div className={cn("flex w-full gap-1 rounded-lg border border-border bg-paper-2 p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium transition",
            value === option.value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}