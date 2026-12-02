import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveWallet } from "@/lib/wallet-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = [
  { value: "cash", label: "نقداً" },
  { value: "bank", label: "بنك" },
  { value: "ccp", label: "CCP" },
  { value: "baridimob", label: "BaridiMob" },
];

export default function WalletDialog({ open, onOpenChange, wallet, onSaved }) {
  const save = useServerFn(saveWallet);
  const [form, setForm] = useState({ name: "", type: "cash", opening_balance: "", is_default: false });

  useEffect(() => {
    if (!open) return;
    setForm(
      wallet
        ? { name: wallet.name || "", type: wallet.type || "cash", opening_balance: String(wallet.opening_balance ?? ""), is_default: wallet.is_default === true }
        : { name: "", type: "cash", opening_balance: "", is_default: false },
    );
  }, [open, wallet]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success(wallet ? "تم تحديث المحفظة" : "تمت إضافة المحفظة");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم المحفظة");
    mutation.mutate({
      id: wallet?.id || null,
      name: form.name.trim(),
      type: form.type,
      opening_balance: Number(form.opening_balance) || 0,
      is_default: form.is_default,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{wallet ? "تعديل محفظة" : "محفظة جديدة"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="w-name">الاسم</Label>
            <Input id="w-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Cash" />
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
              <Label htmlFor="w-opening">رصيد افتتاحي</Label>
              <Input id="w-opening" type="number" className="num" value={form.opening_balance} onChange={(e) => setForm({ ...form, opening_balance: e.target.value })} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-[12.5px] text-foreground">
            <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} className="h-4 w-4 rounded border-input" />
            المحفظة الافتراضية للتحصيل
          </label>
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