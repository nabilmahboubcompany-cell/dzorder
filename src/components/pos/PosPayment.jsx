import { AlertTriangle, CreditCard, Loader2, Wallet } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const METHODS = [
  { value: "cash", label: "نقدًا", icon: Wallet },
  { value: "card", label: "بطاقة", icon: CreditCard },
  { value: "credit", label: "آجل", icon: AlertTriangle },
];

export default function PosPayment({
  total = 0,
  method = "cash",
  onMethod,
  paid = 0,
  onPaid,
  change = 0,
  phone = "",
  onPhone,
  notes = "",
  onNotes,
  onSubmit,
  isPending = false,
  canSell = true,
  hasLines = false,
  overStock = [],
  allowOversell = false,
  onAllowOversell,
}) {
  const underpaid = method === "cash" && paid < total;
  const blocked = !canSell || !hasLines || isPending || underpaid || (overStock.length > 0 && !allowOversell);

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap gap-1.5">
        {METHODS.map((item) => {
          const active = method === item.value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              disabled={!canSell}
              onClick={() => onMethod?.(item.value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-40",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {method === "cash" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11.5px] text-muted-foreground">المبلغ المدفوع</span>
            <Input
              type="number"
              min={0}
              step={100}
              value={paid || ""}
              onChange={(event) => onPaid?.(Math.max(0, Number(event.target.value) || 0))}
              className="num h-9 text-end"
              placeholder="0"
              disabled={!canSell}
            />
          </label>
          <div>
            <span className="mb-1 block text-[11.5px] text-muted-foreground">الباقي</span>
            <div className="num flex h-9 items-center justify-end rounded-md border border-border bg-paper-2 px-3 text-[13px] font-semibold text-foreground">
              {formatMoney(Math.max(0, change))}
            </div>
          </div>
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1 block text-[11.5px] text-muted-foreground">هاتف العميل</span>
        <Input
          value={phone}
          onChange={(event) => onPhone?.(event.target.value)}
          placeholder="05XXXXXXXX"
          dir="auto"
          inputMode="tel"
          className="h-9 text-[12.5px]"
          disabled={!canSell}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-[11.5px] text-muted-foreground">ملاحظات</span>
        <Textarea
          value={notes}
          onChange={(event) => onNotes?.(event.target.value)}
          rows={2}
          className="min-h-[54px] text-[12.5px]"
          disabled={!canSell}
        />
      </label>

      {overStock.length > 0 ? (
        <div className="space-y-2 rounded-md border border-warning-300 bg-warning-50 px-3 py-2 text-[11.5px] text-warning-800">
          <p className="flex items-start gap-1.5 font-medium">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            الكمية تتجاوز المخزون: {overStock.join(" · ")}
          </p>
          <label className="flex items-center justify-between gap-2">
            <span>تأكيد البيع رغم نقص المخزون</span>
            <Switch checked={allowOversell} onCheckedChange={(value) => onAllowOversell?.(value === true)} />
          </label>
        </div>
      ) : null}

      {underpaid ? (
        <p className="text-[11.5px] text-destructive">المبلغ المدفوع أقل من الإجمالي</p>
      ) : null}

      <Button type="button" onClick={onSubmit} disabled={blocked} className="h-11 w-full text-[13px] font-semibold">
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        الدفع · {formatMoney(total)}
      </Button>
    </section>
  );
}