import { Check, Copy, Settings2, Trash2 } from "lucide-react";
import TemplateSectionsPreview from "@/components/templates/TemplateSectionsPreview";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// بطاقة قالب صفحة: معاينة المقاطع، حالة التعيين، وأدوات النسخ والتخصيص.
export default function TemplateCard({ template, busy, onActivate, onDuplicate, onEdit, onDelete }) {
  return (
    <article
      className={cn(
        "dz-3d-card flex flex-col gap-2.5 rounded-lg border bg-card p-3",
        template.is_active ? "border-primary/40 ring-1 ring-primary/20" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-semibold text-foreground">{template.name}</h3>
          <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted-foreground">{template.note || "قالب صفحة"}</p>
        </div>
        {template.is_active ? (
          <span className="chip-success inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
            <Check className="h-3 w-3" /> نشط
          </span>
        ) : (
          <span className="chip-neutral shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium">غير معيَّن</span>
        )}
      </div>

      <div className="max-h-44 overflow-y-auto rounded-md border border-border bg-paper-2/60 p-1.5">
        <TemplateSectionsPreview sections={template.sections} compact />
      </div>

      <p className="num text-[10.5px] text-muted-foreground">{template.sections.length} مقطع في هذا القالب</p>

      <div className="mt-auto flex items-center gap-1.5 pt-0.5">
        <Button
          size="sm"
          variant={template.is_active ? "outline" : "default"}
          className="h-7 flex-1 text-[11px]"
          disabled={template.is_active || busy}
          onClick={onActivate}
        >
          {template.is_active ? "القالب النشط" : "تعيين كنشط"}
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-7 w-7"
          aria-label="نسخ القالب"
          disabled={busy}
          onClick={onDuplicate}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="outline" className="h-7 w-7" aria-label="تخصيص القالب" onClick={onEdit}>
          <Settings2 className="h-3.5 w-3.5" />
        </Button>
        {!template.is_active ? (
          <Button
            size="icon"
            variant="outline"
            className="h-7 w-7 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
            aria-label="حذف القالب"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </article>
  );
}