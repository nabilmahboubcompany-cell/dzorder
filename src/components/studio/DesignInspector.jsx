import { Moon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import ColorField from "@/components/studio/ColorField";
import ThemeGallery from "@/components/studio/ThemeGallery";
import { FONT_PAIRS, fontPairMeta } from "@/lib/store-design";
import { BUTTON_SHAPES, CONTENT_WIDTHS, CORNER_STYLES, SECTION_SPACINGS } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const Chips = ({ options, value, onPick }) => (
  <div className="flex flex-wrap gap-1.5">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        onClick={() => onPick(option.value)}
        className={cn(
          "rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors",
          value === option.value
            ? "border-primary bg-accent text-accent-foreground"
            : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const Label = ({ children }) => <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">{children}</p>;

export default function DesignInspector({
  design,
  onChange,
  themes,
  currentTheme,
  onApplyPreset,
  onApplySaved,
  onSaveCustom,
  busy,
}) {
  const pickPair = (value) => {
    const pair = fontPairMeta(value);
    if (!pair) return;
    onChange({ font_pair: pair.value, font_family: pair.body, heading_font: pair.heading });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>الألوان</Label>
        <div className="space-y-1.5 rounded-md border border-border bg-card p-2.5">
          <ColorField label="الأساسي" value={design.primary} onChange={(value) => onChange({ primary: value })} />
          <ColorField label="الثانوي" value={design.secondary} onChange={(value) => onChange({ secondary: value })} />
          <ColorField label="الخلفية" value={design.background} onChange={(value) => onChange({ background: value })} />
          <ColorField label="النص" value={design.text} onChange={(value) => onChange({ text: value })} />
        </div>
      </div>

      <div>
        <Label>أزواج الخطوط العربية</Label>
        <div className="space-y-1">
          {FONT_PAIRS.map((pair) => {
            const active = design.font_pair === pair.value;
            return (
              <button
                key={pair.value}
                type="button"
                onClick={() => pickPair(pair.value)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-start transition-colors",
                  active ? "border-primary bg-accent" : "border-border bg-card hover:border-primary/40",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-semibold text-foreground">{pair.label}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{pair.hint}</span>
                </span>
                {active ? <span className="h-2 w-2 shrink-0 rounded-full bg-primary" /> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label>انحناء الحواف</Label>
        <Chips options={CORNER_STYLES} value={design.corner_style} onPick={(value) => onChange({ corner_style: value })} />
      </div>

      <div>
        <Label>التباعد</Label>
        <Chips
          options={SECTION_SPACINGS}
          value={design.section_spacing}
          onPick={(value) => onChange({ section_spacing: value })}
        />
      </div>

      <div>
        <Label>شكل الأزرار</Label>
        <Chips options={BUTTON_SHAPES} value={design.button_shape} onPick={(value) => onChange({ button_shape: value })} />
      </div>

      <div>
        <Label>عرض الحاوية</Label>
        <Chips
          options={CONTENT_WIDTHS}
          value={design.content_width}
          onPick={(value) => onChange({ content_width: value })}
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-2.5 py-2">
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-foreground">
          <Moon className="h-3.5 w-3.5 text-muted-foreground" /> وضع ليلي
        </span>
        <Switch checked={design.dark_mode === true} onCheckedChange={(checked) => onChange({ dark_mode: checked })} />
      </div>

      <div className="border-t border-border pt-3">
        <ThemeGallery
          current={currentTheme}
          themes={themes}
          busy={busy}
          onApplyPreset={onApplyPreset}
          onApplySaved={onApplySaved}
          onSaveCustom={onSaveCustom}
        />
      </div>
    </div>
  );
}