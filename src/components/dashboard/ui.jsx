import { AlertTriangle, RefreshCw } from "lucide-react";
import { statusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** رأس صفحة واحد الشكل في كل الشاشات: عنوان h2، وصف سطر واحد، تبويبات، وإجراءات. */
export function PageHeader({ title, description, tabs, action }) {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="t-h2 text-foreground">{title}</h1>
          {description ? (
            <p className="mt-1 line-clamp-1 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      {tabs ? <div className="mt-4">{tabs}</div> : null}
    </div>
  );
}

const TONES = {
  default: "bg-card text-foreground",
  brand: "bg-accent text-accent-foreground",
  ink: "bg-rail text-white",
  navy: "bg-rail text-white",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "default", className }) {
  const dark = tone === "ink" || tone === "navy";
  return (
    <div className={cn("dz-panel-3d rounded-lg border border-border p-4 sm:p-5", TONES[tone] || TONES.default, className)}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-[12.5px] font-medium", dark ? "text-rail-foreground" : "text-muted-foreground")}>{label}</p>
        {Icon ? (
          <Icon
            className={cn("h-4 w-4 shrink-0", dark ? "text-rail-muted" : "text-muted-foreground/60")}
            strokeWidth={1.75}
          />
        ) : null}
      </div>
      <p
        className={cn(
          "t-kpi mt-3 font-display",
          dark ? "text-white" : "text-foreground",
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className={cn("mt-2 text-[11.5px]", dark ? "text-rail-muted" : "text-muted-foreground")}>{hint}</p>
      ) : null}
    </div>
  );
}

export function StatusBadge({ status, className }) {
  const meta = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11px] font-medium",
        meta.tone,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {meta.label}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line-strong bg-card px-6 py-16 text-center">
      {Icon ? (
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-paper-2 text-muted-foreground">
          <Icon className="h-6 w-6" strokeWidth={1.5} />
        </span>
      ) : null}
      <p className="text-[16px] font-semibold text-foreground">{title}</p>
      {description ? <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** خطأ داخل الكتلة نفسها، مع إعادة المحاولة — لا يترك الصفحة بلا محتوى. */
export function ErrorBlock({ title = "تعذر تحميل هذا القسم", description, onRetry, className }) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <AlertTriangle className="h-6 w-6 text-destructive" strokeWidth={1.6} />
      <p className="text-[16px] font-semibold text-foreground">{title}</p>
      {description ? <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-paper-2"
        >
          <RefreshCw className="h-3.5 w-3.5" /> إعادة المحاولة
        </button>
      ) : null}
    </div>
  );
}

export function Panel({ children, className }) {
  return <div className={cn("dz-panel-3d rounded-lg border border-border bg-card", className)}>{children}</div>;
}

export function PanelHeader({ title, description, action, className }) {
  return (
    <div
      className={cn(
        "flex min-h-[52px] items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-semibold leading-tight text-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}