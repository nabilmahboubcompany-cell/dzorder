import { Check, ExternalLink, History, Loader2, Monitor, Redo2, Rocket, Smartphone, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SURFACE_LABELS } from "@/lib/theme-sections";
import { cn } from "@/lib/utils";

const PAGES = ["home", "product", "landing", "brand"];

const DeviceButton = ({ active, onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={cn(
      "grid h-7 w-7 place-items-center rounded transition-colors",
      active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
    )}
  >
    {children}
  </button>
);

export default function BuilderTopBar({
  surface,
  onSurface,
  targets = [],
  targetId,
  onTarget,
  device,
  onDevice,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  dirty,
  autosavedAt,
  previewUrl,
  onPublish,
  publishing,
  canPublish,
  onOpenVersions,
  versionsCount = 0,
}) {
  return (
    <div className="sticky top-0 z-20 -mx-4 mb-4 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={surface} onValueChange={onSurface}>
          <SelectTrigger className="h-9 w-[170px] text-[12px]">
            <SelectValue placeholder="اختر الصفحة" />
          </SelectTrigger>
          <SelectContent>
            {PAGES.map((page) => (
              <SelectItem key={page} value={page} className="text-[12px]">
                {SURFACE_LABELS[page]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {targets.length ? (
          <Select value={targetId || ""} onValueChange={onTarget}>
            <SelectTrigger className="h-9 w-[200px] text-[12px]">
              <SelectValue placeholder="اختر العنصر" />
            </SelectTrigger>
            <SelectContent>
              {targets.map((target) => (
                <SelectItem key={target.id} value={target.id} className="text-[12px]">
                  {target.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5">
          <DeviceButton active={device === "desktop"} onClick={() => onDevice("desktop")} label="معاينة الحاسوب">
            <Monitor className="h-3.5 w-3.5" />
          </DeviceButton>
          <DeviceButton active={device === "mobile"} onClick={() => onDevice("mobile")} label="معاينة الهاتف">
            <Smartphone className="h-3.5 w-3.5" />
          </DeviceButton>
        </div>

        <div className="flex items-center gap-0.5 rounded-md border border-border bg-card p-0.5">
          <DeviceButton active={false} onClick={onUndo} label="تراجع">
            <span className={cn(!canUndo && "opacity-30")}>
              <Undo2 className="h-3.5 w-3.5" />
            </span>
          </DeviceButton>
          <DeviceButton active={false} onClick={onRedo} label="إعادة">
            <span className={cn(!canRedo && "opacity-30")}>
              <Redo2 className="h-3.5 w-3.5" />
            </span>
          </DeviceButton>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Check className="h-3 w-3 text-primary" />
          {dirty ? "مسودة غير منشورة — حفظ تلقائي" : "كل التغييرات منشورة"}
          {autosavedAt ? <span className="num opacity-70">· {String(autosavedAt).slice(11, 16)}</span> : null}
        </p>

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Button variant="outline" className="h-9 gap-1.5 text-[12px]" onClick={onOpenVersions}>
            <History className="h-3.5 w-3.5" /> الإصدارات
            <span className="num opacity-60">{versionsCount}</span>
          </Button>
          {previewUrl ? (
            <Button asChild variant="outline" className="h-9 gap-1.5 text-[12px]">
              <a href={previewUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> معاينة
              </a>
            </Button>
          ) : null}
          <Button
            className="h-9 gap-1.5 rounded-md bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={onPublish}
            disabled={publishing || !canPublish}
          >
            {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            نشر
          </Button>
        </div>
      </div>
    </div>
  );
}