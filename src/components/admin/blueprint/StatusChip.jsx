import { Chip } from "@/components/admin/kit";
import { cn } from "@/lib/utils";

const TONE = {
  emerald: "emerald",
  amber: "amber",
  danger: "danger",
  info: "info",
  neutral: "neutral",
};

export default function StatusChip({ tone = "neutral", dot = true, children, className }) {
  return (
    <Chip tone={TONE[tone] || "neutral"} dot={dot} className={cn("h-5 px-2 text-[11px]", className)}>
      {children}
    </Chip>
  );
}

const MARKS = {
  yes: { symbol: "●", className: "text-primary", label: "معلن" },
  partial: { symbol: "◐", className: "text-chart-3", label: "جزئي" },
  no: { symbol: "–", className: "text-muted-foreground/40", label: "غير معلن" },
  unknown: { symbol: "؟", className: "text-muted-foreground/60", label: "غير مؤكد" },
};

export function Mark({ value }) {
  const mark = MARKS[value] || MARKS.no;
  return (
    <span
      title={mark.label}
      aria-label={mark.label}
      className={cn("num inline-grid h-6 w-6 place-items-center rounded-md text-[13px] leading-none", mark.className)}
    >
      {mark.symbol}
    </span>
  );
}

export function MarkLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
      {Object.entries(MARKS).map(([key, mark]) => (
        <span key={key} className="inline-flex items-center gap-1.5">
          <Mark value={key} />
          {mark.label}
        </span>
      ))}
    </div>
  );
}