import ColorField from "@/components/studio/ColorField";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const FIELDS = [
  { key: "primary", label: "الأساسي" },
  { key: "secondary", label: "الثانوي" },
  { key: "background", label: "الخلفية" },
  { key: "surface", label: "السطح" },
  { key: "text", label: "النص" },
  { key: "border", label: "الحدود" },
];

export default function PaletteTab({ tokens, setGroup }) {
  const palette = tokens.palette;
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <ColorField
            key={field.key}
            label={field.label}
            value={palette[field.key]}
            onChange={(value) => setGroup("palette", { [field.key]: value })}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5">
        <div>
          <Label className="text-[11.5px] text-foreground">وضع داكن</Label>
          <p className="text-[10.5px] text-muted-foreground">يقلب أسطح المتجر إلى الداكنة مع الحفاظ على لون العلامة.</p>
        </div>
        <Switch checked={palette.dark_mode === true} onCheckedChange={(value) => setGroup("palette", { dark_mode: value })} />
      </div>
    </div>
  );
}