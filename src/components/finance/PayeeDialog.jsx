import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { savePayee } from "@/lib/wallet-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = [
  { value: "agent", label: "وكيل" },
  { value: "marketer", label: "مسوّق" },
  { value: "supplier", label: "مورد" },
  { value: "driver", label: "سائق" },
  { value: "other", label: "أخرى" },
];

const empty = () => ({ name: "", type: "agent", phone: "", note: "" });

export default function PayeeDialog({ open, onOpenChange, payee, onSaved }) {
  const save = useServerFn(savePayee);
  const [form, setForm] = useState(empty());

  useEffect(() => {
    if (!open) return;
    setForm(payee ? { name: payee.name || "", type: payee.type || "agent", phone: payee.phone || "", note: payee.note || "" } : empty());
  }, [open, payee]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success("تم حفظ المستفيد");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم المستفيد");
    mutation.mutate({ id: payee?.id || null, name: form.name.trim(), type: form.type, phone: form.phone, note: form.note });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{payee ? "تعديل مستفيد" : "مستفيد جديد"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="py-name">الاسم</Label>
            <Input id="py-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
              <Label htmlFor="py-phone">الهاتف</Label>
              <Input id="py-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="05…" />
            </div>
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