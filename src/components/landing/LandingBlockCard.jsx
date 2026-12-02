import { ChevronDown, ChevronUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import ImageUploader from "@/components/media/ImageUploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

function ItemsEditor({ field, value, onChange }) {
  const rows = Array.isArray(value) ? value : [];
  const setRow = (index, key, next) =>
    onChange(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: next } : row)));

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="rounded-lg border border-navy-100 bg-white p-2.5">
          <div className="flex items-start gap-2">
            <div className="flex-1 space-y-1.5">
              {field.itemFields.map((itemField) => (
                <div key={itemField.key}>
                  <Label className="text-[10.5px] text-navy-500">{itemField.label}</Label>
                  {itemField.key === "answer" || itemField.key === "text" ? (
                    <Textarea
                      rows={2}
                      maxLength={itemField.max}
                      value={row[itemField.key] || ""}
                      onChange={(event) => setRow(index, itemField.key, event.target.value)}
                      className="mt-1 text-[12px]"
                    />
                  ) : (
                    <Input
                      maxLength={itemField.max}
                      value={row[itemField.key] || ""}
                      onChange={(event) => setRow(index, itemField.key, event.target.value)}
                      className="mt-1 h-8 text-[12px]"
                    />
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
              className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md text-navy-400 hover:bg-red-50 hover:text-red-600"
              aria-label="حذف السطر"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
      {rows.length < field.max ? (
        <button
          type="button"
          onClick={() => onChange([...rows, {}])}
          className="flex items-center gap-1 text-[11.5px] font-medium text-brand-700 hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> إضافة سطر
        </button>
      ) : null}
    </div>
  );
}

function BlockField({ field, block, setValue }) {
  const value = block.values?.[field.key];

  if (field.kind === "images") {
    return (
      <ImageUploader
        value={Array.isArray(value) ? value : []}
        onChange={(next) => setValue(field.key, next)}
        max={field.max}
        hint={`حتى ${field.max} صور — تظهر في الصفحة بهذا الترتيب.`}
      />
    );
  }

  return (
    <div>
      <Label className="text-[11px] text-navy-600">{field.label}</Label>
      {field.kind === "select" ? (
        <Select value={value || field.default} onValueChange={(next) => setValue(field.key, next)}>
          <SelectTrigger className="mt-1 h-9 text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.kind === "items" ? (
        <div className="mt-1.5">
          <ItemsEditor field={field} value={value} onChange={(next) => setValue(field.key, next)} />
        </div>
      ) : field.kind === "textarea" ? (
        <Textarea
          rows={3}
          maxLength={field.max}
          value={value || ""}
          onChange={(event) => setValue(field.key, event.target.value)}
          className="mt-1 text-[12px]"
        />
      ) : (
        <Input
          maxLength={field.max}
          value={value || ""}
          placeholder={field.placeholder || ""}
          dir={field.kind === "datetime" ? "ltr" : undefined}
          onChange={(event) => setValue(field.key, event.target.value)}
          className="mt-1 h-9 text-[12px]"
        />
      )}
    </div>
  );
}

const iconButton =
  "grid h-7 w-7 place-items-center rounded-md text-navy-400 transition-colors hover:bg-white hover:text-navy-800 disabled:opacity-30 disabled:hover:bg-transparent";

export default function LandingBlockCard({
  block,
  definition,
  index,
  total,
  onChange,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}) {
  const setValue = (key, value) => onChange({ ...block, values: { ...block.values, [key]: value } });

  return (
    <div className="rounded-xl border border-navy-100 bg-navy-50/50">
      <div className="flex items-center justify-between gap-2 border-b border-navy-100 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <GripVertical className="h-3.5 w-3.5 shrink-0 text-navy-300" />
          <span className="truncate text-[12.5px] font-semibold text-navy-800">{definition.label}</span>
          <span className="num text-[10.5px] text-navy-400">{index + 1}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" className={iconButton} onClick={onMoveUp} disabled={index === 0} aria-label="أعلى">
            <ChevronUp className="h-4 w-4" />
          </button>
          <button type="button" className={iconButton} onClick={onMoveDown} disabled={index === total - 1} aria-label="أسفل">
            <ChevronDown className="h-4 w-4" />
          </button>
          <button type="button" className={iconButton} onClick={onDuplicate} aria-label="نسخ">
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={`${iconButton} hover:bg-red-50 hover:text-red-600`}
            onClick={onDelete}
            aria-label="حذف"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5 p-3">
        {definition.fields.map((field) => (
          <BlockField key={field.key} field={field} block={block} setValue={setValue} />
        ))}
      </div>
    </div>
  );
}