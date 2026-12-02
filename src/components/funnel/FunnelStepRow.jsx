import { Draggable } from "@hello-pangea/dnd";
import { ChevronDown, GripVertical, Trash2 } from "lucide-react";
import { stepTypeLabel } from "@/lib/conversion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import FunnelStepSettings from "@/components/funnel/FunnelStepSettings";

const TONES = {
  landing: "bg-blue-50 text-blue-700",
  product: "bg-violet-50 text-violet-700",
  checkout: "bg-emerald-50 text-emerald-700",
  upsell: "bg-amber-50 text-amber-700",
  thankyou: "bg-slate-100 text-slate-600",
};

// صف خطوة قابل للسحب، ويتوسّع لإعداداتها.
export default function FunnelStepRow({
  step,
  index,
  steps,
  products,
  themePages,
  selected,
  onSelect,
  onUpdate,
  onRemove,
}) {
  return (
    <Draggable draggableId={step.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            "rounded-lg border bg-card",
            selected ? "border-primary/50" : "border-border",
            snapshot.isDragging && "shadow-lift",
          )}
        >
          <div className="flex items-center gap-2 px-2.5 py-2.5">
            <span {...provided.dragHandleProps} className="cursor-grab text-muted-foreground" aria-label="اسحب">
              <GripVertical className="h-4 w-4" />
            </span>

            <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", TONES[step.type] || TONES.landing)}>
              {stepTypeLabel(step.type)}
            </span>

            <button type="button" onClick={() => onSelect(step.id)} className="min-w-0 flex-1 text-start">
              <p className="truncate text-[12.5px] font-semibold text-foreground">{step.label || stepTypeLabel(step.type)}</p>
              <p className="truncate text-[10.5px] text-muted-foreground">
                {index + 1} · {step.product_id ? products.find((p) => p.id === step.product_id)?.name || "منتج" : "بدون منتج"}
              </p>
            </button>

            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => onSelect(selected ? "" : step.id)}
              aria-label="إعدادات الخطوة"
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform", selected && "rotate-180")} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive"
              onClick={() => onRemove(step.id)}
              aria-label="حذف الخطوة"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {selected ? (
            <FunnelStepSettings
              step={step}
              steps={steps}
              products={products}
              themePages={themePages}
              onUpdate={onUpdate}
            />
          ) : null}
        </div>
      )}
    </Draggable>
  );
}