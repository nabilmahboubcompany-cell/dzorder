import { useState } from "react";
import { Check, ChevronDown, FileCode2, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODULE_STATUS } from "@/lib/blueprint/audit";
import StatusChip from "@/components/admin/blueprint/StatusChip";

export default function AuditCard({ module }) {
  const [open, setOpen] = useState(false);
  const status = MODULE_STATUS[module.status];

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-right transition-colors hover:bg-muted/30"
      >
        <span className="num mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-border bg-paper-2 text-[11px] font-semibold text-muted-foreground">
          {module.code}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[14.5px] font-semibold text-foreground">{module.title}</span>
            <StatusChip tone={status.tone}>{status.label}</StatusChip>
            <span className="num rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">{module.phase}</span>
          </span>
          <span className="mt-1 block text-[12px] leading-6 text-muted-foreground">{module.summary}</span>
        </span>
        <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="grid gap-5 border-t border-border bg-paper-2/40 px-4 py-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Check className="h-3.5 w-3.5 text-primary" /> موجود فعلاً
            </p>
            <ul className="space-y-1.5">
              {module.exists.map((item) => (
                <li key={item} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Minus className="h-3.5 w-3.5 text-chart-3" /> ما ينقص
            </p>
            <ul className="space-y-1.5">
              {module.gaps.map((item) => (
                <li key={item} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-chart-3/80" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          {module.files.length ? (
            <div className="lg:col-span-2">
              <p className="mb-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                <FileCode2 className="h-3.5 w-3.5" /> أين يوجد في الكود
              </p>
              <div className="flex flex-wrap gap-1.5">
                {module.files.map((file) => (
                  <code key={file} className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/70" dir="ltr">
                    {file}
                  </code>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}