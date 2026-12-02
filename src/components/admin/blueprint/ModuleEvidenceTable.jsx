import { MODULE_EVIDENCE } from "@/lib/blueprint/validation";
import StatusChip from "@/components/admin/blueprint/StatusChip";

export default function ModuleEvidenceTable() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-right text-[12px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">الوحدة</th>
              <th className="px-3 py-2.5 font-medium">الأثر في الكود</th>
              <th className="px-3 py-2.5 font-medium">الحكم</th>
              <th className="px-3 py-2.5 font-medium">الدليل</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {MODULE_EVIDENCE.map((row) => (
              <tr key={row.code} className="align-top">
                <td className="px-3 py-3">
                  <p className="font-medium text-foreground">
                    <span className="num text-muted-foreground">{row.code} · </span>
                    {row.title}
                  </p>
                </td>
                <td className="px-3 py-3 text-[10.5px] leading-6 text-foreground/70" dir="auto">{row.artifact}</td>
                <td className="px-3 py-3">
                  <StatusChip tone={row.verdict === "verified" ? "emerald" : "amber"}>
                    {row.verdict === "verified" ? "مطابق" : "مطابق جزئياً"}
                  </StatusChip>
                </td>
                <td className="px-3 py-3 text-[11px] leading-6 text-foreground/70">{row.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}