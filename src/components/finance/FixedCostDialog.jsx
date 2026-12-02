import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveFixedCost } from "@/lib/cost-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FREQUENCIES = [
  { value: "monthly", label: "شهري" },
  { value: "quarterly", label: "ربع سنوي" },
  { value: "yearly", label: "سنوي" },
];

const CATEGORIES = [
  { value: "rent", label: "إيجار" },
  { value: "salaries", label: "رواتب" },
  { value: "subscriptions", label: "اشتراكات" },
  { value: "internet", label: "إنترنت" },
  { value: "other", label: "أخرى" },
];

const today = () => new Date().toISOString().slice(0, 10);
const empty = () => ({
  title: "",
  amount: "",
  frequency: "monthly",
  category: "rent",
  start_date: today(),
  end_date: "",
  is_active: true,
});

export default function FixedCostDialog({ open, onOpenChange, cost, onSaved }) {
  const save = useServerFn(saveFixedCost);
  const [form, setForm] = useState(empty());

  useEffect(() => {
    if (!open) return;
    setForm(
      cost
        ? {
            title: cost.title || "",
            amount: String(cost.amount ?? ""),
            frequency: cost.frequency || "monthly",
            category: cost.category || "rent",
            start_date: cost.start_date || today(),
            end_date: cost.end_date || "",
            is_active: cost.is_active !== false,
          }
        : empty(),
    );
  }, [open, cost]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success(cost ? "تم تحديث التكلفة" : "تمت إضافة التكلفة");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.title.trim()) return toast.error("اكتب اسم التكلفة");
    mutation.mutate({
      id: cost?.id || null,
      title: form.title.trim(),
      amount: Number(form.amount) || 0,
      frequency: form.frequency,
      category: form.category,
      start_date: form.start_date,
      end_date: form.end_date || "",
      is_active: form.is_active,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{cost ? "تعديل تكلفة ثابتة" : "تكلفة ثابتة جديدة"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="fc-title">البيان</Label>
            <Input id="fc-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="إيجار المكتب" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fc-amount">المبلغ</Label>
              <Input id="fc-amount" type="number" className="num" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <Label>التكرار</Label>
              <Select value={form.frequency} onValueChange={(value) => setForm({ ...form, frequency: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FREQUENCIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>الفئة</Label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="fc-start">تبدأ من</Label>
              <Input id="fc-start" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="fc-end">تنتهي في (اختياري)</Label>
            <Input id="fc-end" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جارٍ الحفظ…" : "حفظ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}