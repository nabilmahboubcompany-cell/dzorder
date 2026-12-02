import { Fragment } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { Copy, Eye, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sectionDefinition } from "@/lib/theme-sections";
import { cn } from "@/lib/utils";

const GROUP_LABELS = {
  always: "يظهر في كل الصفحات",
  page: "أقسام الصفحة",
};

const groupOf = (section) => (sectionDefinition(section.type)?.core ? "always" : "page");

// العمود الأيمن: قائمة الأقسام مجمّعة بالترتيب، مع إضافة وحذف وإخفاء وسحب.
export default function SectionsRail({
  sections = [],
  selectedId,
  onSelect,
  onAdd,
  onRemove,
  onToggleHidden,
  onDuplicate,
  onReorder,
}) {
  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <p className="text-[12.5px] font-semibold text-foreground">أقسام الصفحة</p>
        <span className="num text-[11px] text-muted-foreground">{sections.length}</span>
      </div>

      <div className="p-2">
        {sections.length === 0 ? (
          <p className="rounded-md border border-dashed border-line-strong bg-paper-2/60 px-3 py-6 text-center text-[11.5px] text-muted-foreground">
            لا توجد أقسام بعد. أضف أول قسم.
          </p>
        ) : (
          <DragDropContext onDragEnd={onReorder}>
            <Droppable droppableId="builder-sections">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-1.5">
                  {sections.map((section, index) => {
                    const definition = sectionDefinition(section.type);
                    if (!definition) return null;
                    const active = section.id === selectedId;
                    const group = groupOf(section);
                    const showHeader = index === 0 || groupOf(sections[index - 1]) !== group;
                    return (
                      <Fragment key={section.id}>
                        {showHeader ? (
                          <p className="px-1 pt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70">
                            {GROUP_LABELS[group]}
                          </p>
                        ) : null}
                        <Draggable draggableId={section.id} index={index}>
                          {(draggable) => (
                            <div
                              ref={draggable.innerRef}
                              {...draggable.draggableProps}
                              className={cn(
                                "group flex min-h-11 items-center gap-1 rounded-md border px-1.5 py-1.5 transition-colors",
                                active
                                  ? "border-primary bg-accent"
                                  : "border-transparent bg-paper-2/60 hover:border-border hover:bg-card",
                                section.hidden && "opacity-60",
                              )}
                            >
                              <button
                                type="button"
                                {...(draggable.dragHandleProps || {})}
                                aria-label="سحب لإعادة الترتيب"
                                className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-muted-foreground/60 hover:text-foreground active:cursor-grabbing"
                              >
                                <GripVertical className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelect(section.id)}
                                className="flex min-h-9 min-w-0 flex-1 items-center text-start"
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <span className="num text-[10px] text-muted-foreground">{index + 1}</span>
                                  <span
                                    className={cn(
                                      "truncate text-[11.5px] font-medium",
                                      active ? "text-accent-foreground" : "text-foreground",
                                    )}
                                  >
                                    {definition.label}
                                  </span>
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleHidden(section.id)}
                                aria-label={section.hidden ? "إظهار" : "إخفاء"}
                                className="grid h-9 w-8 shrink-0 place-items-center rounded text-muted-foreground hover:bg-paper-3 hover:text-foreground"
                              >
                                {section.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicate(section.id)}
                                aria-label="تكرار"
                                className="grid h-9 w-8 shrink-0 place-items-center rounded text-muted-foreground hover:bg-paper-3 hover:text-foreground"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              {definition.core ? null : (
                                <button
                                  type="button"
                                  onClick={() => onRemove(section.id)}
                                  aria-label="حذف"
                                  className="grid h-9 w-8 shrink-0 place-items-center rounded text-muted-foreground hover:bg-paper-3 hover:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </Draggable>
                      </Fragment>
                    );
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}

        <Button className="mt-2 h-11 w-full gap-1.5 text-[12px] sm:h-9" onClick={onAdd}>
          <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> إضافة قسم
        </Button>
      </div>
    </div>
  );
}