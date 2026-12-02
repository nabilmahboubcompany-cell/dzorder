import { ENTITY_PLAN, MIGRATION_STEPS, RELATIONS } from "@/lib/blueprint/architecture";

const RISK_CLASS = {
  منخفض: "chip-success",
  متوسط: "chip-warning",
  مرتفع: "chip-danger",
};

export default function DataModelTable() {
  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">علاقات المصدر الواحد</h3>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-[12px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-3 py-2 font-medium">من</th>
                  <th className="px-3 py-2 font-medium">إلى</th>
                  <th className="px-3 py-2 font-medium">القاعدة</th>
                  <th className="px-3 py-2 font-medium">الضابط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {RELATIONS.map((relation) => (
                  <tr key={`${relation.from}-${relation.to}`}>
                    <td className="px-3 py-2 font-medium text-foreground" dir="ltr">{relation.from}</td>
                    <td className="px-3 py-2 text-foreground/80" dir="ltr">{relation.to}</td>
                    <td className="px-3 py-2 text-foreground/75">{relation.rule}</td>
                    <td className="px-3 py-2 text-muted-foreground">{relation.guard}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">خطة الكيانات</h3>
        <p className="mb-2 text-[11.5px] text-muted-foreground">التوسيع أولاً؛ الكيان الجديد فقط عند غياب بديل آمن.</p>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-[12px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-3 py-2 font-medium">الكيان</th>
                  <th className="px-3 py-2 font-medium">الإجراء</th>
                  <th className="px-3 py-2 font-medium">التغيير</th>
                  <th className="px-3 py-2 font-medium">الخطر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ENTITY_PLAN.map((row) => (
                  <tr key={row.entity}>
                    <td className="px-3 py-2 font-mono text-[11px] font-medium text-foreground" dir="ltr">{row.entity}</td>
                    <td className="px-3 py-2">
                      <span className={row.action === "جديد" ? "chip-info rounded-full px-2 py-0.5 text-[10.5px]" : "chip-neutral rounded-full px-2 py-0.5 text-[10.5px]"}>
                        {row.action}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-foreground/75">{row.change}</td>
                    <td className="px-3 py-2">
                      <span className={`${RISK_CLASS[row.risk]} rounded-full px-2 py-0.5 text-[10.5px]`}>{row.risk}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-display text-[15px] font-semibold text-foreground">الترحيل غير المدمّر</h3>
        <ol className="relative space-y-3 border-s border-border ps-4">
          {MIGRATION_STEPS.map((step) => (
            <li key={step.order} className="relative">
              <span className="num absolute -start-[1.42rem] top-0.5 grid h-5 w-5 place-items-center rounded-full border border-border bg-card text-[10px] font-semibold text-muted-foreground">
                {step.order}
              </span>
              <p className="text-[12.5px] font-semibold text-foreground">{step.title}</p>
              <p className="mt-0.5 text-[12px] leading-6 text-foreground/75">{step.action}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">ضمان السلامة: {step.safety}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}