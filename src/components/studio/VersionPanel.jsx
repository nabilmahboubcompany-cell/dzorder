import { Clock, Eye, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function VersionPanel({ versions = [], onPreview, onRestore, busy }) {
  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
        <p className="text-[12.5px] font-semibold text-foreground">سجل الإصدارات</p>
        <span className="num ms-auto text-[11px] text-muted-foreground">{versions.length}</span>
      </div>
      {versions.length === 0 ? (
        <p className="px-4 py-5 text-center text-[11.5px] text-muted-foreground">
          لا إصدارات بعد. كل عملية نشر تحفظ نسخة قابلة للاسترجاع.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {versions.map((version) => (
            <li key={version.id} className="flex items-center gap-2 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-foreground">{version.label || "نسخة"}</p>
                <p className="num truncate text-[10.5px] text-muted-foreground">
                  {String(version.published_at || "").slice(0, 16).replace("T", " ")} · {version.sections_count} أقسام
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPreview(version.id)}
                aria-label="معاينة النسخة"
                className={cn("grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-paper-2 hover:text-foreground")}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => onRestore(version.id)}
                className="h-7 gap-1 rounded-md px-2 text-[11px]"
              >
                {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                استرجاع
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}