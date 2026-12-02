import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { saveLedgerEntry } from "@/lib/finance-fns";
import { LEDGER_CATEGORIES, LEDGER_METHODS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const today = () => new Date().toISOString().slice(0, 10);

export default function LedgerFormDialog({ open, onOpenChange, entry }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!open) return;
    setForm(
      entry
        ? {
            direction: entry.direction,
            category: entry.category,
            title: entry.title,
            amount: entry.amount,
            entry_date: entry.entry_date || today(),
            payment_method: entry.payment_method || "cash",
            reference: entry.reference || "",
            notes: entry.notes || "",
            settled: entry.settled !== false,
          }
        : {
            direction: "expense",
            category: "ads",
            title: "",
            amount: "",
            entry_date: today(),
            payment_method: "cash",
            reference: "",
            notes: "",
            settled: true,
          },
    );
  }, [open, entry?.id]);

  const mutation = useMutation({
    mutationFn: (payload) => saveLedgerEntry({ data: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      toast.success(entry ? "تم تحديث الحركة" : "تم تسجيل الحركة");
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const categories = LEDGER_CATEGORIES.filter((item) => item.direction === form?.direction);

  const submit = () => {
    if (!form) return;
    if (form.title.trim().length < 2) {
      toast.error("أدخل بياناً واضحاً");
      return;
    }
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("أدخل مبلغاً أكبر من صفر");
      return;
    }
    mutation.mutate({
      id: entry?.id || null,
      direction: form.direction,
      category: form.category,
      title: form.title.trim(),
      amount,
      entry_date: form.entry_date || today(),
      payment_method: form.payment_method,
      reference: form.reference,
      notes: form.notes,
      settled: form.settled,
    });
  };

  if (!form) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{entry ? "تعديل حركة مالية" : "حركة مالية جديدة"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>النوع</Label>
              <Select
                value={form.direction}
                onValueChange={(value) =>
                  setForm({
                    ...form,
                    direction: value,
                    category: value === "income" ? "delivery_collection" : "ads",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">دخل</SelectItem>
                  <SelectItem value="expense">مصروف</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الفئة</Label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>البيان</Label>
            <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="إعلانات فيسبوك — حملة نوفمبر" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>المبلغ (دج)</Label>
              <Input type="number" min="0" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>التاريخ</Label>
              <Input type="date" value={form.entry_date} onChange={(event) => setForm({ ...form, entry_date: event.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>طريقة الدفع</Label>
              <Select value={form.payment_method} onValueChange={(value) => setForm({ ...form, payment_method: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEDGER_METHODS.map((method) => (
                    <SelectItem key={method.value} value={method.value}>
                      {method.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>المرجع</Label>
              <Input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder="رقم وصل، رقم عملية" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
            <div>
              <p className="text-sm text-navy-700">تم استلام / دفع المبلغ فعلياً</p>
              <p className="text-[11px] text-navy-400">الدخل غير المحصّل يظهر في المبالغ قيد التحصيل.</p>
            </div>
            <Switch checked={form.settled} onCheckedChange={(value) => setForm({ ...form, settled: value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}