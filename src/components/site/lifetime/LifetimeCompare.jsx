import { Check, Minus } from "lucide-react";
import { formatPrice } from "@/lib/plans";

export default function LifetimeCompare({ price }) {
  const rows = [
    { label: "السعر", life: `${formatPrice(price)} دج مرة واحدة`, starter: "1,900 دج / شهر", advanced: "9,900 دج / شهر" },
    { label: "المجموع في السنة", life: "0 دج بعد اليوم", starter: `${formatPrice(1900 * 12)} دج`, advanced: `${formatPrice(9900 * 12)} دج` },
    { label: "الطلبيات", life: "بلا حد", starter: "300 / شهر", advanced: "بلا حد" },
    { label: "أعضاء الفريق", life: "بلا حد", starter: "مستخدم واحد", advanced: "بلا حد" },
    { label: "المتاجر", life: "بلا حد", starter: "متجر واحد", advanced: "بلا حد" },
    { label: "المخزون والمالية", life: "كامل", starter: "أساسي", advanced: "كامل" },
    { label: "التجديد", life: "لا يوجد", starter: "كل شهر", advanced: "كل شهر" },
  ];

  return (
    <section className="border-t border-border bg-paper-2 py-16 lg:py-24">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المقارنة</p>
          <h2 className="mt-4 font-display text-[clamp(1.8rem,4vw,2.8rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            مرة واحدة… ولا كل شهر؟
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
            نفس المنصة في الخطط الثلاث. الفرق في المدة والسقف — والفرق الأكبر في آخر السنة.
          </p>
        </div>

        <div className="mt-8 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-paper">
                <th className="px-4 py-3 text-start text-[11px] font-semibold text-muted-foreground"> </th>
                <th className="px-4 py-3 text-start text-[11.5px] font-semibold text-primary">مدى الحياة</th>
                <th className="px-4 py-3 text-start text-[11.5px] font-semibold text-muted-foreground">Starter</th>
                <th className="px-4 py-3 text-start text-[11.5px] font-semibold text-muted-foreground">Advanced</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 text-[12px] text-muted-foreground">{row.label}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                      <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
                      {row.life}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                      <Minus className="h-3.5 w-3.5 shrink-0 text-line-strong" strokeWidth={3} />
                      {row.starter}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                      <Minus className="h-3.5 w-3.5 shrink-0 text-line-strong" strokeWidth={3} />
                      {row.advanced}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          الأسعار المعروضة هي أسعار الخطط الشهرية الحالية بالدينار الجزائري، دون خصم الدفع المسبق.
        </p>
      </div>
    </section>
  );
}