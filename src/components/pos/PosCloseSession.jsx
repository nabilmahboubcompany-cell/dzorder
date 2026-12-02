import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PosCloseSession({ session, canClose = true, onClose, isPending = false }) {
  const expected = Number(session?.cash_expected) || 0;
  const [counted, setCounted] = useState(expected);

  useEffect(() => {
    setCounted(Number(session?.cash_expected) || 0);
  }, [session?.id, session?.cash_expected]);

  const difference = Math.round((Number(counted) || 0) - expected);

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-foreground">إغلاق الجلسة</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          {session?.sales_count || 0} عملية بيع في الجلسة الحالية
        </p>
      </div>

      <div className="flex items-center justify-between text-[12.5px]">
        <span className="text-muted-foreground">النقد المتوقع</span>
        <span className="num font-medium text-foreground">{formatMoney(expected)}</span>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11.5px] text-muted-foreground">النقد المعدود</span>
        <Input
          type="number"
          min={0}
          step={100}
          value={counted}
          onChange={(event) => setCounted(Math.max(0, Number(event.target.value) || 0))}
          className="num h-9 text-end"
          disabled={!canClose}
        />
      </label>

      <div className="flex items-center justify-between rounded-md border border-border bg-paper-2 px-3 py-2 text-[12.5px]">
        <span className="text-muted-foreground">فرق نقدي</span>
        <span
          className={cn(
            "num font-semibold",
            difference === 0 ? "text-foreground" : difference > 0 ? "text-primary" : "text-destructive",
          )}
        >
          {formatMoney(difference)}
        </span>
      </div>

      <Button
        type="button"
        className="w-full"
        disabled={!canClose || isPending}
        onClick={() => onClose?.(Math.max(0, Number(counted) || 0))}
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        إغلاق الجلسة
      </Button>
    </section>
  );
}