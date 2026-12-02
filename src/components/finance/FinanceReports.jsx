import { useState } from "react";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const MODES = [
  { value: "daily", label: "يومي" },
  { value: "weekly", label: "أسبوعي" },
  { value: "monthly", label: "شهري" },
];

const aggregate = (series, size) => {
  const map = {};
  series.forEach((row) => {
    const index = Math.floor(series.indexOf(row) / size);
    const key = `${row.date} → ${series[Math.min(series.indexOf(row) + size - 1, series.length - 1)].date}`;
    map[index] = map[index] || { label: key, revenue: 0, expenses: 0, profit: 0 };
    map[index].revenue += row.revenue;
    map[index].expenses += row.expenses;
    map[index].profit += row.profit;
  });
  return Object.keys(map)
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => map[key]);
};

export default function FinanceReports({ series, monthly }) {
  const [mode, setMode] = useState("monthly");

  let rows = [];
  if (mode === "monthly") {
    rows = monthly.map((row) => ({ label: row.month, revenue: row.revenue, expenses: row.cost + row.expenses, profit: row.profit }));
  } else if (mode === "weekly") {
    rows = aggregate(series.slice(-60), 7);
  } else {
    rows = series.slice(-14).map((row) => ({ label: row.date, revenue: row.revenue, expenses: row.expenses, profit: row.profit }));
  }

  const max = Math.max(1, ...rows.map((row) => Math.max(row.revenue, row.expenses)));

  return (
    <div>
      <div className="mb-3 flex items-center gap-1 rounded-lg bg-navy-50 p-1">
        {MODES.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setMode(item.value)}
            className={cn(
              "flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              mode === item.value ? "bg-white text-navy-900 shadow-sm" : "text-navy-500",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-navy-500">لا توجد بيانات في هذه الفترة.</p>
      ) : (
        <div className="max-h-[320px] space-y-3 overflow-y-auto pl-1">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="mb-1 flex justify-between text-[11px] text-navy-500">
                <span className="num">{row.label}</span>
                <span className="num font-semibold text-navy-700">{formatMoney(row.revenue)}</span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-navy-100">
                <div className="h-full bg-brand-500" style={{ width: `${(row.revenue / max) * 100}%` }} />
                <div className="h-full bg-rose-400" style={{ width: `${(row.expenses / max) * 100}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-[10px]">
                <span className="num text-rose-600">مصاريف {formatMoney(row.expenses)}</span>
                <span className={cn("num font-semibold", row.profit >= 0 ? "text-brand-700" : "text-rose-600")}>
                  ربح {formatMoney(row.profit)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}