import { Check, Flag, Target } from "lucide-react";
import { PHASES, PHASE_STATUS } from "@/lib/blueprint/roadmap";
import StatusChip from "@/components/admin/blueprint/StatusChip";

export default function PhaseList() {
  return (
    <div className="space-y-3">
      {PHASES.map((phase) => {
        const status = PHASE_STATUS[phase.status];
        return (
          <div key={phase.id} className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex flex-wrap items-start gap-3 border-b border-border px-4 py-3">
              <span className="num mt-0.5 rounded-md border border-border bg-paper-2 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                {phase.id}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-[15px] font-semibold text-foreground">{phase.title}</h3>
                  <StatusChip tone={status.tone}>{status.label}</StatusChip>
                  <span className="text-[10.5px] text-muted-foreground">جهد {phase.effort}</span>
                </div>
                <p className="mt-1 text-[12px] leading-6 text-muted-foreground">{phase.goal}</p>
              </div>
            </div>

            <div className="grid gap-5 px-4 py-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Flag className="h-3.5 w-3.5" /> النطاق
                </p>
                <ul className="space-y-1.5">
                  {phase.scope.map((item) => (
                    <li key={item} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground/30" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Target className="h-3.5 w-3.5" /> معايير القبول
                </p>
                <ul className="space-y-1.5">
                  {phase.acceptance.map((item) => (
                    <li key={item} className="flex gap-2 text-[12px] leading-6 text-foreground/80">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  يعتمد على: {phase.depends.length ? phase.depends.join(" · ") : "لا شيء"} — الخطر: {phase.risk}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}