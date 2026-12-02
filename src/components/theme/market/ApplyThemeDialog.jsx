import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { describeTokens } from "@/lib/theme-labels";

// تأكيد التطبيق: يوضح ما سيتغير فعلاً قبل الكتابة على المتجر.
export default function ApplyThemeDialog({ open, onOpenChange, theme, tokens, current, pending, onConfirm }) {
  const before = describeTokens(current);
  const after = describeTokens(tokens);
  const changed = after
    .map((row, index) => ({ ...row, previous: before[index]?.value || "—" }))
    .filter((row) => row.value !== row.previous);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>تطبيق سمة {theme?.name || ""}</DialogTitle>
          <DialogDescription>
            ستُحدَّث واجهة المتجر العامة فوراً. بيانات الطلبات والمنتجات والمخزون لا تتأثر.
          </DialogDescription>
        </DialogHeader>

        {changed.length ? (
          <div className="space-y-2">
            {changed.map((row) => (
              <div key={row.key} className="rounded-md border border-border bg-paper-2/60 p-2.5">
                <p className="text-[11.5px] font-semibold text-foreground">{row.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  <span className="line-through opacity-70">{row.previous}</span>
                  <span className="mx-1.5 text-foreground">←</span>
                  <span className="text-foreground">{row.value}</span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-md border border-border bg-paper-2/60 p-3 text-[12px] text-muted-foreground">
            هذه السمة مطابقة لإعداداتك الحالية، لن يتغير شكل المتجر.
          </p>
        )}

        <p className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 p-2.5 text-[11px] leading-relaxed text-warning-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          يمكنك استرجاع الشكل السابق من سجل الإصدارات في إعدادات السمة.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button onClick={onConfirm} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            تطبيق السمة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}