import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveFxRate } from "@/lib/cost-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const today = () => new Date().toISOString().slice(0, 10);
const empty = () => ({ currency: "USD", rate: "", effective_from: today(), note: "" });

export default function FxRateDialog({ open, onOpenChange, rate, onSaved }) {
  const save = useServerFn(saveFxRate);
  const [form, setForm] = useState(empty());

  useEffect(() => {
    if (!open) return;
    setForm(
      rate
        ? { currency: rate.currency || "USD", rate: String(rate.rate ?? ""), effective_from: rate.effective_from || today(), note: rate.note || "" }
        : empty(),
    );
  }, [open, rate]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success(rate ? "تم تحديث سعر الصرف" : "تمت إضافة سعر الصرف");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!(Number(form.rate) > 0)) return toast.error("أدخل سعر صرف صحيحاً");
    mutation.mutate({
      id: rate?.id || null,
      currency: form.currency,
      rate: Number(form.rate),
      effective_from: form.effective_from,
      note: form.note,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{rate ? "تعديل سعر الصرف" : "سعر صرف جديد"}</DialogTitle>
          <DialogDescription>
            السعر يُطبّق على كل إنفاق إعلاني من تاريخ السريان فصاعداً، وتبقى السجلات القديمة على سعرها.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>العملة</Label>
              <Select value={form.currency} onValueChange={(value) => setForm({ ...form, currency: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD — دولار</SelectItem>
                  <SelectItem value="EUR">EUR — يورو</SelectItem>
                  <SelectItem value="GBP">GBP — جنيه</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="fx-rate">كم دج لوحدة واحدة</Label>
              <Input id="fx-rate" type="number" step="0.01" className="num" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="fx-date">تاريخ السريان</Label>
            <Input id="fx-date" type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="fx-note">ملاحظة</Label>
            <Input id="fx-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="سعر السوق الموازي" />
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