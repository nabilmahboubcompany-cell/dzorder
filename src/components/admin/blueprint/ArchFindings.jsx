import { ARCH_FINDINGS } from "@/lib/blueprint/validation";
import StatusChip from "@/components/admin/blueprint/StatusChip";
import { Panel } from "@/components/admin/kit";

const TONE = { مرتفع: "danger", متوسط: "amber", منخفض: "neutral" };

export default function ArchFindings() {
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      {ARCH_FINDINGS.map((finding) => {
        const closed = finding.status === "closed";
        return (
          <Panel key={finding.title} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-foreground">{finding.title}</p>
              <span className="flex shrink-0 items-center gap-1.5">
                {closed ? <StatusChip tone="emerald">مغلق</StatusChip> : null}
                <StatusChip tone={TONE[finding.severity] || "neutral"}>{finding.severity}</StatusChip>
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-6 text-muted-foreground" dir="auto">{finding.evidence}</p>
            <p className="mt-1.5 text-[11px] leading-6 text-foreground/75">
              <span className="font-semibold">الأثر: </span>
              {finding.impact}
            </p>
            <p className="mt-1 text-[11px] leading-6 text-foreground/75">
              <span className={closed ? "font-semibold text-primary" : "font-semibold text-primary"}>
                {closed ? "الإغلاق: " : "التصحيح: "}
              </span>
              {closed ? finding.resolution : finding.fix}
            </p>
          </Panel>
        );
      })}
    </div>
  );
}