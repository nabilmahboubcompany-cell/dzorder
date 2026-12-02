import { cn } from "@/lib/utils";
import Skeleton from "@/components/ds/Skeleton";

/**
 * جدول موحّد: columns=[{ key, header, render?, align?, className? }]
 */
export default function DataTable({ columns = [], rows = [], loading = false, empty, className, rowKey = "id" }) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-[12px] border border-border bg-card", className)}>
      <table className="w-full min-w-[560px] border-collapse text-start">
        <thead>
          <tr className="border-b border-border bg-paper-2">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "whitespace-nowrap px-3.5 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground",
                  column.align === "end" ? "text-end" : "text-start",
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <tr key={`skeleton-${index}`} className="border-b border-border last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className="px-3.5 py-3">
                      <Skeleton className="h-3.5 w-full max-w-[140px]" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row, index) => (
                <tr
                  key={row[rowKey] ?? index}
                  className="border-b border-border transition-colors last:border-0 hover:bg-paper-2/70"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "px-3.5 py-3 text-[13px] text-foreground",
                        column.align === "end" ? "text-end num" : "text-start",
                        column.cellClassName,
                      )}
                    >
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 ? <div className="border-t border-border p-4">{empty}</div> : null}
    </div>
  );
}