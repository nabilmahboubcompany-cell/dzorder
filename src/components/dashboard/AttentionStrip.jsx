import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TONE_CLASS = {
  warning: "chip-warning",
  danger: "chip-danger",
  info: "chip-info",
  neutral: "chip-neutral",
};

/**
 * Row of soft tinted counters for whatever needs the merchant's attention on
 * this page. Always rendered: when nothing is pending it confirms the calm state.
 */
export default function AttentionStrip({ items = [], calmText = "كل شيء تحت السيطرة، لا يوجد ما يحتاج تدخلاً." }) {
  const active = items.filter((item) => item && Number(item.value) > 0);

  if (!active.length) {
    return (
      <div className="mb-3 flex items-center gap-2.5 rounded-lg bg-accent px-4 py-3 text-[12.5px] font-medium text-accent-foreground">
        <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
        {calmText}
      </div>
    );
  }

  return (
    <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {active.slice(0, 4).map((item) => (
        <Link
          key={item.label}
          to={item.to}
          className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-3 transition-colors hover:bg-paper-2"
        >
          <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", TONE_CLASS[item.tone] || TONE_CLASS.neutral)}>
            <item.icon className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="num font-display text-[19px] font-bold leading-none text-foreground">{item.value}</p>
            <p className="mt-1 truncate text-[11.5px] text-muted-foreground">{item.label}</p>
          </div>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-line-strong transition-colors group-hover:text-primary" />
        </Link>
      ))}
    </div>
  );
}