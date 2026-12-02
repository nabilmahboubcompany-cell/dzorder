import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveCostRule } from "@/lib/cost-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = [
  { value: "packaging", label: "تغليف" },
  { value: "agent_commission", label: "عمولة وكيل" },
  { value: "cod_fee", label: "رسوم الدفع عند الاستلام" },
  { value: "other", label: "أخرى" },
];

const CALCS = [
  { value: "per_order", label: "مبلغ ثابت لكل طلب" },
  { value: "percent_cod", label: "نسبة من مبلغ COD" },
  { value: "percent_revenue", label: "نسبة من قيمة الطلب" },
];

const empty = () => ({ name: "", type: "packaging", calc: "per_order", value: "" });

export default function CostRuleDialog({ open, onOpenChange, rule, onSaved }) {
  const save = useServerFn(saveCostRule);
  const [form, setForm] = useState(empty());

  useEffect(() => {
    if (!open) return;
    setForm(
      rule
        ? { name: rule.name || "", type: rule.type || "packaging", calc: rule.calc || "per_order", value: String(rule.value ?? "") }
        : empty(),
    );
  }, [open, rule]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success(rule ? "تم تحديث القاعدة" : "تمت إضافة القاعدة");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم القاعدة");
    mutation.mutate({
      id: rule?.id || null,
      name: form.name.trim(),
      type: form.type,
      calc: form.calc,
      value: Number(form.value) || 0,
      is_active: true,
    });
  };

  const isPercent = form.calc !== "per_order";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{rule ? "تعديل قاعدة تكلفة" : "قاعدة تكلفة لكل طلب"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="cr-name">الاسم</Label>
            <Input id="cr-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="تغليف الكرتون" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>النوع</Label>
              <Select value={form.type} onValueChange={(value) => setForm({ ...form, type: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{isPercent ? "النسبة %" : "المبلغ (دج)"}</Label>
              <Input type="number" className="num" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>طريقة الحساب</Label>
            <Select value={form.calc} onValueChange={(value) => setForm({ ...form, calc: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CALCS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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