import { Pencil, Trash2, Zap } from "lucide-react";
import { CHANNEL_LABEL, TRIGGER_LABEL } from "@/lib/marketing";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export default function RuleCard({ rule, onEdit, onDelete, onToggle, busy }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line p-4 last:border-0 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 shrink-0 text-primary" />
          <p className="truncate font-medium">{rule.name}</p>
          {!rule.is_active ? (
            <span className="rounded-full bg-paper-3 px-2 py-0.5 text-[11px] text-muted-foreground">موقوفة</span>
          ) : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {TRIGGER_LABEL[rule.trigger] || rule.trigger}
          {rule.delay_hours > 0 ? ` · بعد ${rule.delay_hours} ساعة` : " · فوراً"}
          {` · ${CHANNEL_LABEL[rule.channel] || rule.channel}`}
          {` · ${rule.sent_count} رسالة أُرسلت`}
        </p>
        <p className="mt-2 line-clamp-2 whitespace-pre-line text-sm text-muted-foreground">{rule.body}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Switch
          checked={rule.is_active}
          onCheckedChange={(value) => onToggle(rule, value)}
          disabled={busy}
          aria-label="تشغيل القاعدة"
        />
        <Button variant="ghost" size="icon" onClick={() => onEdit(rule)} aria-label="تعديل">
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(rule.id)}
          aria-label="حذف"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}