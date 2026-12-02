import { COSTS, RISKS, VERIFICATION } from "@/lib/blueprint/roadmap";

export default function RiskTable() {
  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">المخاطر ومعالجتها</h3>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[12px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-3 py-2 font-medium">الخطر</th>
                  <th className="px-3 py-2 font-medium">الأثر</th>
                  <th className="px-3 py-2 font-medium">الاحتمال</th>
                  <th className="px-3 py-2 font-medium">المعالجة</th>
                  <th className="px-3 py-2 font-medium">المرحلة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {RISKS.map((risk) => (
                  <tr key={risk.risk} className="align-top">
                    <td className="px-3 py-2.5 font-medium text-foreground">{risk.risk}</td>
                    <td className="px-3 py-2.5 text-foreground/75">{risk.impact}</td>
                    <td className="px-3 py-2.5 text-foreground/70">{risk.likelihood}</td>
                    <td className="px-3 py-2.5 text-foreground/75">{risk.mitigation}</td>
                    <td className="num px-3 py-2.5 text-muted-foreground">{risk.phase}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">التكاليف والتبعيات</h3>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-[12px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-3 py-2 font-medium">البند</th>
                  <th className="px-3 py-2 font-medium">النوع</th>
                  <th className="px-3 py-2 font-medium">التقدير</th>
                  <th className="px-3 py-2 font-medium">ملاحظة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {COSTS.map((cost) => (
                  <tr key={cost.item}>
                    <td className="px-3 py-2.5 font-medium text-foreground">{cost.item}</td>
                    <td className="px-3 py-2.5 text-foreground/70">{cost.kind}</td>
                    <td className="px-3 py-2.5 text-foreground/75">{cost.estimate}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{cost.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">نتائج التحقق الفعلية</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {VERIFICATION.map((row) => (
            <div key={row.check} className="rounded-lg border border-border bg-card p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-medium text-foreground">{row.check}</p>
                <span className="num rounded-full bg-accent px-2 py-0.5 text-[10.5px] font-semibold text-accent-foreground">{row.result}</span>
              </div>
              <p className="mt-1 text-[11.5px] leading-6 text-muted-foreground">{row.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}