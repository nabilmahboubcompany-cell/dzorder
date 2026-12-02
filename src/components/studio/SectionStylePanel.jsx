import { RotateCcw } from "lucide-react";
import { defaultStyle } from "@/lib/theme-sections";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    key: "background",
    label: "الخلفية",
    options: [
      { value: "none", label: "بدون" },
      { value: "soft", label: "رمادي فاتح" },
      { value: "tint", label: "لون المتجر" },
      { value: "ink", label: "داكن" },
      { value: "custom", label: "لون خاص" },
    ],
  },
  {
    key: "padding",
    label: "التباعد",
    options: [
      { value: "none", label: "ملتصق" },
      { value: "compact", label: "ضيق" },
      { value: "normal", label: "عادي" },
      { value: "roomy", label: "واسع" },
    ],
  },
  {
    key: "align",
    label: "المحاذاة",
    options: [
      { value: "start", label: "بداية" },
      { value: "center", label: "وسط" },
    ],
  },
  {
    key: "animation",
    label: "الحركة",
    options: [
      { value: "none", label: "بدون" },
      { value: "fade", label: "ظهور" },
      { value: "zoom", label: "تكبير" },
      { value: "slide", label: "انزلاق" },
    ],
  },
];

export default function SectionStylePanel({ style, onChange, groups }) {
  const current = { ...defaultStyle(), ...(style || {}) };
  const visible = groups ? GROUPS.filter((group) => groups.includes(group.key)) : GROUPS;

  return (
    <div className="space-y-3">
      {visible.map((group) => (
        <div key={group.key}>
          <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {group.options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ ...current, [group.key]: option.value })}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                  current[group.key] === option.value
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ))}

      {current.background === "custom" ? (
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label="لون الخلفية"
            value={current.bg_color || "#f4f4f5"}
            onChange={(event) => onChange({ ...current, bg_color: event.target.value })}
            className="h-9 w-12 cursor-pointer rounded-md border border-border bg-card"
          />
          <Input
            dir="ltr"
            value={current.bg_color || ""}
            placeholder="#f4f4f5"
            onChange={(event) => onChange({ ...current, bg_color: event.target.value })}
            className="num h-9 max-w-[130px] text-[12px]"
          />
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => onChange(defaultStyle())}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RotateCcw className="h-3 w-3" /> إعادة التنسيق الافتراضي
      </button>
    </div>
  );
}