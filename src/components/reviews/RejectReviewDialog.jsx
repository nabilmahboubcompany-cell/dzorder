import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const QUICK_REASONS = ["محتوى غير لائق", "تقييم مزيّف أو مكرر", "لا يخص المنتج", "لغة مسيئة"];

export default function RejectReviewDialog({ open, onOpenChange, onConfirm, pending = false }) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>رفض التقييم</DialogTitle>
          <DialogDescription>سبب الرفض يُحفظ مع التقييم ليعرف فريقك لماذا لم يُنشر.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label className="text-[12px]">سبب الرفض</Label>
          <Textarea
            rows={3}
            maxLength={240}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="اكتب سبباً واضحاً…"
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setReason(item)}
                className="rounded-md border border-border px-2 py-1 text-[10.5px] text-muted-foreground hover:bg-paper-2 hover:text-foreground"
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" className="h-9" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            type="button"
            className="h-9 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={pending || !reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            تأكيد الرفض
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}