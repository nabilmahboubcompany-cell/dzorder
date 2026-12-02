import { SECTION_VALIDATION, VALIDATION_STATUS } from "@/lib/blueprint/validation";
import StatusChip from "@/components/admin/blueprint/StatusChip";
import { Panel } from "@/components/admin/kit";

export default function ValidationSections() {
  return (
    <div className="grid gap-2.5 lg:grid-cols-2">
      {SECTION_VALIDATION.map((section) => {
        const status = VALIDATION_STATUS[section.status];
        return (
          <Panel key={section.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-semibold text-foreground">{section.title}</p>
              <StatusChip tone={status.tone}>{status.label}</StatusChip>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-6 text-muted-foreground">{section.finding}</p>
          </Panel>
        );
      })}
    </div>
  );
}