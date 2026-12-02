import { CLAIM_CHECKS } from "@/lib/blueprint/validation";
import { cn } from "@/lib/utils";

export default function ClaimTable() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-right text-[12px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">الادعاء</th>
              <th className="px-3 py-2.5 font-medium">في الوثيقة</th>
              <th className="px-3 py-2.5 font-medium">في الكود</th>
              <th className="px-3 py-2.5 font-medium">الحكم</th>
              <th className="px-3 py-2.5 font-medium">الدليل</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {CLAIM_CHECKS.map((row) => {
              const wrong = row.verdict === "خطأ";
              return (
                <tr key={row.claim} className="align-top">
                  <td className="px-3 py-3 font-medium text-foreground">{row.claim}</td>
                  <td className="num px-3 py-3 text-muted-foreground line-through decoration-destructive/40">{row.claimed}</td>
                  <td className={cn("num px-3 py-3 font-semibold", wrong ? "text-destructive" : "text-primary")}>{row.actual}</td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                        wrong ? "chip-danger" : "chip-success",
                      )}
                    >
                      {row.verdict}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[11px] leading-6 text-foreground/70">{row.evidence}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}