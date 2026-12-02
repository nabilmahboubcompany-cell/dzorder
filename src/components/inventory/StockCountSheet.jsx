import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCheck, Loader2, Save } from "lucide-react";
import { applyStockCount, saveStockCount } from "@/lib/stock-count-fns";
import { formatNumber } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const keyOf = (line) => `${line.product_id}:${line.variant_id || "base"}`;

export default function StockCountSheet({ session, canWrite }) {
  const queryClient = useQueryClient();
  const [counts, setCounts] = useState({});

  useEffect(() => {
    const initial = {};
    (session.lines ?? []).forEach((line) => {
      if (line.counted !== null && line.counted !== undefined) initial[keyOf(line)] = String(line.counted);
    });
    setCounts(initial);
  }, [session.id, session.lines]);

  const lines = session.lines ?? [];
  const readOnly = session.status !== "draft" || !canWrite;

  const rows = useMemo(
    () =>
      lines.map((line) => {
        const raw = counts[keyOf(line)];
        const counted = raw === undefined || raw === "" ? null : Math.round(Number(raw));
        return {
          ...line,
          key: keyOf(line),
          countedValue: Number.isFinite(counted) ? counted : null,
          diff: Number.isFinite(counted) ? counted - line.expected : 0,
        };
      }),
    [lines, counts],
  );

  const countedRows = rows.filter((row) => row.countedValue !== null);
  const diffRows = countedRows.filter((row) => row.diff !== 0);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveStockCount({
        data: {
          id: session.id,
          counts: rows.map((row) => ({
            product_id: row.product_id,
            variant_id: row.variant_id || null,
            counted: row.countedValue,
          })),
        },
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(`تم حفظ العدّ — ${result.counted} صنف، ${result.differences} فرق`);
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ الجرد"),
  });

  const applyMutation = useMutation({
    mutationFn: () => applyStockCount({ data: { id: session.id } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      toast.success(
        `تمت تسوية ${result.adjusted} صنف${result.conflicts ? ` — ${result.conflicts} تعارض يحتاج إعادة` : ""}`,
      );
    },
    onError: (error) => toast.error(error?.message || "تعذر تطبيق التسوية"),
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
          <span className="num">
            تم عدّ <b className="text-foreground">{formatNumber(countedRows.length)}</b> من{" "}
            {formatNumber(rows.length)}
          </span>
          <span className="num">
            فروق <b className={diffRows.length ? "text-amber-700" : "text-foreground"}>{formatNumber(diffRows.length)}</b>
          </span>
        </div>
        {!readOnly ? (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-9 gap-2 text-[12.5px]"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ العدّ
            </Button>
            <Button
              className="h-9 gap-2 bg-brand-600 text-[12.5px] font-semibold hover:bg-brand-700"
              onClick={() => applyMutation.mutate()}
              disabled={applyMutation.isPending || diffRows.length === 0}
            >
              {applyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
              تسوية جماعية ({formatNumber(diffRows.length)})
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-paper-2">
            <tr>
              <th className="px-4 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الصنف</th>
              <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الرمز</th>
              <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الرصيد الدفتري</th>
              <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">العدّ الفعلي</th>
              <th className="px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground">الفرق</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.key} className="hover:bg-paper-2/60">
                <td className="px-4 py-2.5">
                  <p className="text-[13px] font-medium text-foreground">{row.product_name}</p>
                  {row.label ? <p className="text-[11px] text-muted-foreground">{row.label}</p> : null}
                </td>
                <td className="px-3 py-2.5 text-[11.5px] text-muted-foreground">{row.sku || "—"}</td>
                <td className="num px-3 py-2.5 text-muted-foreground">{formatNumber(row.expected)}</td>
                <td className="px-3 py-2.5">
                  <Input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={counts[row.key] ?? ""}
                    disabled={readOnly}
                    onChange={(event) => setCounts((prev) => ({ ...prev, [row.key]: event.target.value }))}
                    className="h-8 w-24 text-[12.5px]"
                    placeholder="—"
                  />
                </td>
                <td className="px-3 py-2.5">
                  {row.countedValue === null ? (
                    <span className="text-[11.5px] text-muted-foreground">لم يُعدّ</span>
                  ) : (
                    <span
                      className={cn(
                        "num rounded-full px-2 py-0.5 text-[11px] font-bold",
                        row.diff === 0
                          ? "bg-paper-3 text-muted-foreground"
                          : row.diff > 0
                            ? "bg-brand-50 text-brand-700"
                            : "bg-red-50 text-red-600",
                      )}
                    >
                      {row.diff > 0 ? `+${row.diff}` : row.diff}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}