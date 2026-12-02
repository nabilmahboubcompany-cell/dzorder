import { Fragment, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { COMPLEXITY, DZ_STATUS, MATRIX, PLATFORM_COLUMNS } from "@/lib/blueprint/matrix";
import { Mark, MarkLegend } from "@/components/admin/blueprint/StatusChip";
import StatusChip from "@/components/admin/blueprint/StatusChip";

const AREAS = ["الكل", ...Array.from(new Set(MATRIX.map((row) => row.area)))];

export default function MatrixTable() {
  const [area, setArea] = useState("الكل");
  const [open, setOpen] = useState(null);

  const rows = useMemo(() => (area === "الكل" ? MATRIX : MATRIX.filter((row) => row.area === area)), [area]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {AREAS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setArea(item)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
                area === item
                  ? "border-foreground/15 bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <MarkLegend />
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-right">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                <th className="px-3 py-2.5 font-medium">القدرة</th>
                {PLATFORM_COLUMNS.map((column) => (
                  <th key={column.id} className="px-1.5 py-2.5 text-center font-medium">
                    {column.name}
                  </th>
                ))}
                <th className="px-3 py-2.5 font-medium">DzOrder</th>
                <th className="w-8 px-1 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const expanded = open === row.key;
                const dz = DZ_STATUS[row.dz];
                return (
                  <Fragment key={row.key}>
                    <tr
                      onClick={() => setOpen(expanded ? null : row.key)}
                      className={cn(
                        "cursor-pointer border-b border-border/70 text-[12.5px] transition-colors last:border-0",
                        expanded ? "bg-muted/40" : "hover:bg-muted/25",
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-foreground">{row.label}</p>
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">{row.area}</p>
                      </td>
                      {PLATFORM_COLUMNS.map((column) => (
                        <td key={column.id} className="px-1.5 py-2.5 text-center">
                          <Mark value={row.platforms[column.id]} />
                        </td>
                      ))}
                      <td className="px-3 py-2.5">
                        <StatusChip tone={dz.tone}>{dz.label}</StatusChip>
                      </td>
                      <td className="px-1 py-2.5 text-muted-foreground">
                        <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
                      </td>
                    </tr>
                    {expanded ? (
                      <tr className="border-b border-border bg-paper-2/60">
                        <td colSpan={PLATFORM_COLUMNS.length + 3} className="px-3 py-4">
                          <div className="grid gap-4 lg:grid-cols-3">
                            <div className="space-y-3">
                              <Field label="المشكلة التي تحلّها" value={row.problem} />
                              <Field label="البيانات المطلوبة" value={row.data} />
                              <Field label="الوظائف الخلفية" value={row.backend} />
                            </div>
                            <div className="space-y-3">
                              <Field label="التكاملات الخارجية" value={row.integrations} />
                              <Field label="التعقيد" value={COMPLEXITY[row.complexity]} />
                              <Field label="التوافق مع DzOrder" value={row.compatibility} />
                            </div>
                            <div className="space-y-3">
                              <Field label="حالة DzOrder" value={row.dzNote} />
                              <Field label="الخطوة التالية" value={row.next} />
                            </div>
                          </div>
                          <div className="mt-4 border-t border-border pt-3">
                            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">الأدلة المنشورة</p>
                            <ul className="mt-1.5 space-y-1">
                              {row.evidence.map((item) => (
                                <li key={item.note} className="text-[11.5px] leading-6 text-foreground/75">
                                  <span className="font-semibold text-foreground">{item.p}:</span> {item.note}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">اضغط أي سطر لعرض المشكلة والبيانات والوظائف المطلوبة والأدلة.</p>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[12px] leading-6 text-foreground/80">{value}</p>
    </div>
  );
}