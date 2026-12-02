import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Trash2 } from "lucide-react";
import FieldControl from "@/components/studio/FieldControl";
import SectionStylePanel from "@/components/studio/SectionStylePanel";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "content", label: "المحتوى" },
  { value: "design", label: "التصميم" },
];

export default function SectionEditor({
  section,
  definition,
  index,
  total,
  onFieldChange,
  onStyleChange,
  onMove,
  onRemove,
  onDuplicate,
  onToggleHidden,
  dragHandleProps,
}) {
  const [tab, setTab] = useState("content");

  return (
    <div className={cn("rounded-lg border bg-card", section.hidden ? "border-dashed border-line-strong opacity-70" : "border-border")}>
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            {...(dragHandleProps || {})}
            aria-label="سحب القسم لإعادة ترتيبه"
            className="grid h-6 w-4 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/60 hover:text-foreground active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span className="num grid h-5 w-5 shrink-0 place-items-center rounded bg-paper-2 text-[10.5px] font-bold text-muted-foreground">
            {index + 1}
          </span>
          <p className="truncate text-[12.5px] font-semibold text-foreground">{definition.label}</p>
          {section.hidden ? (
            <span className="shrink-0 rounded-full bg-paper-2 px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
              مخفي
            </span>
          ) : null}
          {definition.core ? (
            <span className="shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-[9.5px] font-semibold text-accent-foreground">
              أساسي
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onToggleHidden}
            aria-label={section.hidden ? "إظهار القسم" : "إخفاء القسم"}
            className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-foreground"
          >
            {section.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            aria-label="تكرار القسم"
            className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-foreground"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="تحريك لأعلى"
            className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-foreground disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="تحريك لأسفل"
            className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-foreground disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          {definition.core ? null : (
            <button
              type="button"
              onClick={onRemove}
              aria-label="حذف القسم"
              className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1 border-b border-border px-3 py-1.5">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            className={cn(
              "rounded px-2 py-1 text-[11px] font-medium transition-colors",
              tab === item.value ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 p-3">
        {tab === "content"
          ? definition.fields.map((field) => (
              <div key={field.key} className={cn(field.kind === "toggle" && "flex items-center justify-between gap-3")}>
                <div className={cn(field.kind === "toggle" ? "min-w-0" : "mb-1.5")}>
                  <p className="text-[11.5px] font-medium text-muted-foreground">{field.label}</p>
                  {field.hint ? <p className="text-[10.5px] text-muted-foreground/70">{field.hint}</p> : null}
                </div>
                <FieldControl
                  field={field}
                  value={section.values?.[field.key]}
                  onChange={(next) => onFieldChange(field.key, next)}
                />
              </div>
            ))
          : <SectionStylePanel style={section.style} onChange={onStyleChange} />}
      </div>
    </div>
  );
}