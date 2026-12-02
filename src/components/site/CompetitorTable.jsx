import { Check, Minus, X } from "lucide-react";
import { COMPETITORS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { key: "order_workflow", label: "مسار الطلبات" },
  { key: "driver_settlement", label: "تسوية السواق" },
  { key: "inventory", label: "المخزون" },
  { key: "finance", label: "المالية" },
  { key: "storefront", label: "المتجر" },
  { key: "price", label: "السعر" },
];

function Value({ text }) {
  if (/^غير متوفر|^لا يوجد|^يدوي|^أساسي|^بسيط/.test(text)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        {/^غير متوفر|^لا يوجد/.test(text) ? (
          <X className="h-3.5 w-3.5 text-line-strong" strokeWidth={3} />
        ) : (
          <Minus className="h-3.5 w-3.5 text-line-strong" strokeWidth={3} />
        )}
        {text}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground">
      <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
      {text}
    </span>
  );
}

/** Why a seller moves from spreadsheets or a basic store builder to DzOrder. */
export default function CompetitorTable() {
  return (
    <section className="border-t border-border bg-paper-2 py-20 lg:py-28">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">المقارنة</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.2rem)] font-bold leading-[1.15] tracking-tight text-foreground">
            واش تلقى في DzOrder وواش تلقى في غيرها
          </h2>
          <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
            معظم البائعين يبدأون بجدول Excel ومحادثات واتساب، ثم ينتقلون لمنصة متاجر لا تعرف شيئاً عن الدفع عند
            الاستلام. DzOrder بُنيت حول هذا المسار من أول طلب حتى تسوية السائق.
          </p>
        </div>

        <div className="mt-10 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-paper">
                <th className="px-4 py-3 text-start text-[11px] font-semibold text-muted-foreground">المنصة</th>
                {COLUMNS.map((column) => (
                  <th key={column.key} className="px-3 py-3 text-start text-[11px] font-semibold text-muted-foreground">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPETITORS.map((row) => (
                <tr
                  key={row.name}
                  className={cn("border-b border-border last:border-b-0", row.us && "bg-accent/40")}
                >
                  <td className="px-4 py-3">
                    <span className={cn("text-[12.5px] font-semibold", row.us ? "text-accent-foreground" : "text-foreground")}>
                      {row.name}
                    </span>
                    {row.us ? (
                      <span className="ms-2 rounded-full bg-primary px-2 py-0.5 text-[9.5px] font-semibold text-primary-foreground">
                        نحن
                      </span>
                    ) : null}
                  </td>
                  {COLUMNS.map((column) => (
                    <td key={column.key} className="px-3 py-3 align-top">
                      <Value text={row[column.key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          المقارنة مبنية على ما تعلنه هذه الأدوات علناً عن ميزاتها للبائع الجزائري، وليست حكماً على جودتها.
        </p>
      </div>
    </section>
  );
}