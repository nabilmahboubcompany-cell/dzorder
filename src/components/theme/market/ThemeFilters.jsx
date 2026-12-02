import { cn } from "@/lib/utils";

const TONES = [
  { value: "", label: "كل الأنماط" },
  { value: "light", label: "فاتحة" },
  { value: "dark", label: "غامقة" },
];

const STYLES = [
  { value: "", label: "كل الأساليب" },
  { value: "modern", label: "عربية حديثة" },
  { value: "classic", label: "كلاسيكية" },
];

function Group({ label, options, value, onChange }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button
            key={option.value || "all"}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
              value === option.value
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ThemeFilters({ tone, style, onChange, count }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
      <Group label="النمط" options={TONES} value={tone} onChange={(next) => onChange({ tone: next })} />
      <span className="hidden h-4 w-px bg-border sm:block" />
      <Group label="الأسلوب" options={STYLES} value={style} onChange={(next) => onChange({ style: next })} />
      <span className="ms-auto text-[11px] text-muted-foreground">{count} سمة</span>
    </div>
  );
}