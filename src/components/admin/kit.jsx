import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TONES = {
  emerald: { chip: "chip-success", dot: "bg-current" },
  amber: { chip: "chip-warning", dot: "bg-current" },
  danger: { chip: "chip-danger", dot: "bg-current" },
  info: { chip: "chip-info", dot: "bg-current" },
  neutral: { chip: "chip-neutral", dot: "bg-current" },
};

export function Chip({ tone = "neutral", dot = true, children, className }) {
  const style = TONES[tone] || TONES.neutral;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border border-transparent px-2.5 text-[12px] font-medium",
        style.chip,
        className,
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full opacity-70", style.dot)} /> : null}
      {children}
    </span>
  );
}

export function Panel({ className, children }) {
  return <div className={cn("dz-panel-3d rounded-lg border border-border bg-card", className)}>{children}</div>;
}

export function AdminPageHeader({ title, description, badge, action, back }) {
  return (
    <div className="mb-5">
      {back ? (
        <Link to={back.to} className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="t-h2 text-foreground">{title}</h1>
            {badge}
          </div>
          {description ? <p className="mt-1 line-clamp-1 max-w-3xl text-[13px] text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
    </div>
  );
}

export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cn("inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] transition-colors",
              active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
            {option.count !== undefined ? (
              <span className={cn("num text-[11px]", active ? "text-primary/80" : "text-muted-foreground/70")}>
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

const KPI_TONES = {
  default: "text-foreground",
  emerald: "text-chart-4",
  amber: "text-chart-3",
  info: "text-chart-2",
  danger: "text-destructive",
};

export function Kpi({ label, value, hint, tone = "default", to, className }) {
  const body = (
    <>
      <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
      <p className={cn("num mt-3 font-display text-[32px] font-semibold leading-none tracking-tight", KPI_TONES[tone] || KPI_TONES.default, className)}>
        {value}
      </p>
      {hint ? <p className="mt-2 text-[11px] text-muted-foreground">{hint}</p> : null}
    </>
  );

  if (to) {
    return (
      <Link to={to} className="block bg-card p-5 transition-colors hover:bg-muted/50">
        {body}
      </Link>
    );
  }
  return <div className="bg-card p-5">{body}</div>;
}

export function KpiStrip({ children }) {
  return (
    <div className="dz-panel-3d grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
      {children}
    </div>
  );
}

export function TableSkeleton({ rows = 6, className }) {
  return (
    <div className={cn("divide-y divide-border", className)}>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-4 py-4">
          <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          <div className="h-3 flex-1 animate-pulse rounded bg-muted" />
          <div className="hidden h-3 w-24 animate-pulse rounded bg-muted sm:block" />
          <div className="hidden h-3 w-16 animate-pulse rounded bg-muted sm:block" />
        </div>
      ))}
    </div>
  );
}

export function AdminEmpty({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon ? (
        <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "تأكيد",
  tone = "danger",
  pending,
  onConfirm,
  note,
  onNoteChange,
  notePlaceholder,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">{title}</DialogTitle>
          {description ? (
            <DialogDescription className="whitespace-pre-line pt-1 text-[13px] leading-6">{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {onNoteChange ? (
          <Textarea
            rows={3}
            maxLength={300}
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={notePlaceholder || "ملاحظة اختيارية…"}
          />
        ) : null}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            إلغاء
          </Button>
          <Button
            onClick={onConfirm}
            disabled={pending}
            className={cn("gap-2", tone === "danger" && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}