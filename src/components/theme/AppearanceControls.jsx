import { Label } from "@/components/ui/label";
import {
  CORNER_STYLES,
  HEADING_SCALES,
  IMAGE_RATIOS,
  SECTION_SPACINGS,
} from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// Template-level fine tuning shared by the theme studio and the brand studio:
// shape, rhythm, media ratio and heading weight. Each row overrides the
// template's own default without changing the template itself.
const ROWS = [
  { key: "corner_style", label: "زوايا العناصر", fallback: "auto", options: CORNER_STYLES },
  { key: "section_spacing", label: "إيقاع الأقسام", fallback: "comfortable", options: SECTION_SPACINGS },
  { key: "image_ratio", label: "نسبة صور المنتجات", fallback: "auto", options: IMAGE_RATIOS },
  { key: "heading_scale", label: "حجم العناوين", fallback: "medium", options: HEADING_SCALES },
];

export default function AppearanceControls({ value = {}, onChange }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      {ROWS.map((row) => {
        const current = value?.[row.key] || row.fallback;
        return (
          <div key={row.key}>
            <Label className="text-[12px] font-medium text-foreground">{row.label}</Label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {row.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange?.(row.key, option.value)}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                    current === option.value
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
      })}
    </div>
  );
}