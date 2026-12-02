import { Link } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Label } from "@/components/ui/label";

// الألوان الأساسية للمتجر + ألوان العناصر (ترويسة، تذييل، بطاقات، نصوص).
const CORE_FIELDS = [
  { key: "primary", label: "اللون الأساسي" },
  { key: "secondary", label: "اللون الثانوي" },
  { key: "background", label: "خلفية الصفحة" },
];

const ELEMENT_FIELDS = [
  { key: "header_bg", label: "خلفية الترويسة", fallback: "#ffffff" },
  { key: "header_text", label: "نص الترويسة", fallback: "#111318" },
  { key: "footer_bg", label: "خلفية التذييل", fallback: "#0b3b36" },
  { key: "footer_text", label: "نص التذييل", fallback: "#ffffff" },
  { key: "card", label: "خلفية البطاقات", fallback: "#ffffff" },
  { key: "text", label: "لون النصوص", fallback: "#111318" },
  { key: "muted", label: "النصوص الثانوية", fallback: "#474d57" },
];

function Swatch({ label, value, fallback, onChange }) {
  return (
    <div>
      <Label className="text-[11.5px] text-muted-foreground">{label}</Label>
      <div className="mt-1 flex items-center gap-2 rounded-md border border-border bg-card p-1.5">
        <input
          type="color"
          value={value || fallback}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
          aria-label={label}
        />
        <span className="num text-[11px] uppercase text-muted-foreground" dir="ltr">
          {value || "افتراضي"}
        </span>
      </div>
    </div>
  );
}

export default function ColorPanel({ colors, appearance, onChange }) {
  return (
    <Panel>
      <PanelHeader
        title="الألوان"
        description="ألوان المتجر الأساسية، ثم لون كل عنصر على حدة"
        action={<Palette className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
      />
      <div className="p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {CORE_FIELDS.map((field) => (
            <Swatch
              key={field.key}
              label={field.label}
              value={colors[field.key]}
              fallback="#ffffff"
              onChange={(value) => onChange("core", field.key, value)}
            />
          ))}
        </div>

        <div className="mt-4 border-t border-border pt-3.5">
          <p className="text-[11.5px] font-semibold text-foreground">ألوان العناصر</p>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            اترك اللون على «افتراضي» ليتبع القالب المختار.
          </p>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ELEMENT_FIELDS.map((field) => (
              <Swatch
                key={field.key}
                label={field.label}
                value={appearance?.[field.key]}
                fallback={field.fallback}
                onChange={(value) => onChange("appearance", field.key, value)}
              />
            ))}
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Link to="/store" className="font-medium text-primary hover:underline">
            تعديل الشعار والبانر والوصف
          </Link>
        </p>
      </div>
    </Panel>
  );
}