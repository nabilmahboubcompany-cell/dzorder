import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const REASONS = [
  "لم يرد على الهاتف",
  "رقم الهاتف خاطئ",
  "الزبون ألغى الطلب",
  "طلب مكرر",
  "المنتج غير متوفر",
  "العنوان غير واضح",
  "سبب آخر",
];

export default function RejectOrderDialog({ open, orderNumber, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setReason(REASONS[0]);
      setNote("");
    }
  }, [open]);

  const label = reason === "سبب آخر" ? note.trim() : note.trim() ? `${reason} — ${note.trim()}` : reason;

  return (
    <Dialog open={open} onOpenChange={(value) => (!value ? onClose() : null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>رفض الطلب {orderNumber}</DialogTitle>
          <DialogDescription>
            سيُلغى الطلب ويُسترجع مخزونه إن كان محجوزاً. اذكر سبب الرفض ليبقى في سجل الطلب.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>السبب</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{reason === "سبب آخر" ? "اكتب السبب" : "ملاحظة (اختياري)"}</Label>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              placeholder="مثال: اتصلنا مرتين دون رد"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            إلغاء
          </Button>
          <Button
            variant="destructive"
            disabled={busy || (reason === "سبب آخر" && !note.trim())}
            onClick={() => onConfirm(label)}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تأكيد الرفض
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}