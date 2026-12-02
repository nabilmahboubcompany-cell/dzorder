import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Lock, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { FIELD_TYPES, OPTION_TYPES } from "@/lib/order-form";
import AdvancedFieldControls from "@/components/orders/builder/AdvancedFieldControls";

const typeLabel = (field) =>
  field.system ? "خانة أساسية" : FIELD_TYPES.find((type) => type.value === field.type)?.label || "نص";

const metaLine = (field) => {
  const parts = [typeLabel(field)];
  if (field.required) parts.push("إلزامية");
  if (!field.enabled) parts.push("مخفية");
  if (field.full) parts.push("عرض كامل");
  if (field.conditional && (field.conditional.rules?.length || field.conditional.key)) parts.push("شرطية");
  if (field.step != null) parts.push(`خطوة ${Number(field.step) + 1}`);
  if (field.computed?.formula) parts.push("محسوبة");
  if (field.pattern) parts.push("تحقق");
  return parts.join(" · ");
};

export default function FieldRow({
  field,
  index,
  total,
  active,
  tick,
  fields = [],
  steps = [],
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  onSelect,
}) {
  const [open, setOpen] = useState(false);
  const showOptions = OPTION_TYPES.includes(field.type) && !field.system;

  useEffect(() => {
    if (active) setOpen(true);
  }, [active, tick]);

  return (
    <div
      className={cn(
        "rounded-lg border bg-card transition",
        active ? "border-primary/50 ring-1 ring-primary/20" : "border-border",
      )}
    >
      <div className="flex items-center gap-1.5 p-2">
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            className="grid h-4 w-5 place-items-center text-muted-foreground disabled:opacity-25"
            aria-label="أعلى"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            className="grid h-4 w-5 place-items-center text-muted-foreground disabled:opacity-25"
            aria-label="أسفل"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onSelect();
            setOpen((value) => !value);
          }}
          className="min-w-0 flex-1 text-start"
        >
          <span className="block truncate text-[12.5px] font-semibold text-foreground">{field.label}</span>
          <span className="block truncate text-[10.5px] text-muted-foreground">{metaLine(field)}</span>
        </button>

        {field.locked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
            <Lock className="h-2.5 w-2.5" /> أساسي
          </span>
        ) : (
          <>
            <Switch checked={field.enabled} onCheckedChange={(value) => onChange({ enabled: value })} aria-label="ظاهر" />
            {field.system ? null : (
              <>
                <button
                  type="button"
                  onClick={onDuplicate}
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  aria-label="تكرار"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  aria-label="حذف"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </>
        )}
      </div>

      {open ? (
        <div className="space-y-2.5 border-t border-border p-2.5">
          <div className="space-y-1">
            <Label className="text-[11px]">العنوان</Label>
            <Input
              value={field.label}
              onChange={(event) => onChange({ label: event.target.value })}
              maxLength={60}
              className="h-8 text-[12px]"
            />
          </div>

          {!field.system ? (
            <div className="space-y-1">
              <Label className="text-[11px]">النوع</Label>
              <Select value={field.type} onValueChange={(value) => onChange({ type: value })}>
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {!field.system ? (
            <div className="space-y-1">
              <Label className="text-[11px]">النص التوضيحي داخل الخانة</Label>
              <Input
                value={field.placeholder}
                onChange={(event) => onChange({ placeholder: event.target.value })}
                maxLength={80}
                className="h-8 text-[12px]"
              />
            </div>
          ) : null}

          <div className="space-y-1">
            <Label className="text-[11px]">وصف تحت الخانة</Label>
            <Input
              value={field.description}
              onChange={(event) => onChange({ description: event.target.value })}
              maxLength={120}
              className="h-8 text-[12px]"
            />
          </div>

          {showOptions ? (
            <div className="space-y-1">
              <Label className="text-[11px]">الخيارات (سطر لكل خيار)</Label>
              <Textarea
                rows={3}
                value={(field.options || []).join("\n")}
                onChange={(event) =>
                  onChange({ options: event.target.value.split("\n").map((line) => line.slice(0, 40)) })
                }
                className="text-[12px]"
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 pt-0.5">
            <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Switch
                checked={field.required}
                onCheckedChange={(value) => onChange({ required: value })}
                disabled={field.locked}
              />
              إلزامية
            </label>
            {!field.system ? (
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Switch checked={field.full} onCheckedChange={(value) => onChange({ full: value })} />
                عرض كامل
              </label>
            ) : null}
          </div>

          {!field.system ? (
            <AdvancedFieldControls field={field} fields={fields} onChange={onChange} steps={steps} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}