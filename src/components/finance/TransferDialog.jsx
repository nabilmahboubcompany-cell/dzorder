import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { transferBetweenWallets } from "@/lib/wallet-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const today = () => new Date().toISOString().slice(0, 10);

export default function TransferDialog({ open, onOpenChange, wallets = [], onSaved }) {
  const save = useServerFn(transferBetweenWallets);
  const [form, setForm] = useState({ from_wallet_id: "", to_wallet_id: "", amount: "", tx_date: today(), note: "" });

  useEffect(() => {
    if (!open) return;
    setForm({
      from_wallet_id: wallets[0]?.id || "",
      to_wallet_id: wallets[1]?.id || "",
      amount: "",
      tx_date: today(),
      note: "",
    });
  }, [open, wallets]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success("تم التحويل");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر التحويل"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.from_wallet_id || !form.to_wallet_id) return toast.error("اختر المحفظتين");
    if (!(Number(form.amount) > 0)) return toast.error("أدخل مبلغاً صحيحاً");
    mutation.mutate({
      from_wallet_id: form.from_wallet_id,
      to_wallet_id: form.to_wallet_id,
      amount: Number(form.amount),
      tx_date: form.tx_date,
      note: form.note,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تحويل بين المحافظ</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>من</Label>
              <Select value={form.from_wallet_id} onValueChange={(value) => setForm({ ...form, from_wallet_id: value })}>
                <SelectTrigger><SelectValue placeholder="المصدر" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>{wallet.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>إلى</Label>
              <Select value={form.to_wallet_id} onValueChange={(value) => setForm({ ...form, to_wallet_id: value })}>
                <SelectTrigger><SelectValue placeholder="الهدف" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>{wallet.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="tr-amount">المبلغ</Label>
              <Input id="tr-amount" type="number" className="num" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="tr-date">التاريخ</Label>
              <Input id="tr-date" type="date" value={form.tx_date} onChange={(e) => setForm({ ...form, tx_date: e.target.value })} />
            </div>
          </div>
          <div>
            <Label htmlFor="tr-note">ملاحظة</Label>
            <Input id="tr-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جارٍ التحويل…" : "تحويل"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}