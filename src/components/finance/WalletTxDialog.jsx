import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { addWalletTransaction } from "@/lib/wallet-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const today = () => new Date().toISOString().slice(0, 10);

const CATEGORIES = [
  { value: "courier_collection", label: "تحصيل من شركة توصيل" },
  { value: "sale_collection", label: "تحصيل مبيعات" },
  { value: "capital_in", label: "ضخ رأس مال" },
  { value: "expense", label: "مصروف" },
  { value: "payee_payment", label: "دفع لمستفيد" },
  { value: "adjustment", label: "تسوية" },
  { value: "other", label: "أخرى" },
];

export default function WalletTxDialog({ open, onOpenChange, wallets = [], payees = [], walletId, onSaved }) {
  const save = useServerFn(addWalletTransaction);
  const [form, setForm] = useState({
    wallet_id: "",
    direction: "in",
    category: "courier_collection",
    amount: "",
    tx_date: today(),
    payee_id: "",
    reference: "",
    note: "",
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      wallet_id: walletId || wallets.find((wallet) => wallet.is_default)?.id || wallets[0]?.id || "",
      direction: "in",
      category: "courier_collection",
      amount: "",
      tx_date: today(),
      payee_id: "",
      reference: "",
      note: "",
    });
  }, [open, walletId, wallets]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success("تم تسجيل الحركة");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.wallet_id) return toast.error("اختر محفظة");
    if (!(Number(form.amount) > 0)) return toast.error("أدخل مبلغاً صحيحاً");
    mutation.mutate({
      wallet_id: form.wallet_id,
      direction: form.direction,
      category: form.category,
      amount: Number(form.amount),
      tx_date: form.tx_date,
      payee_id: form.direction === "out" && form.category === "payee_payment" ? form.payee_id || null : null,
      reference: form.reference,
      note: form.note,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>حركة محفظة</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>المحفظة</Label>
              <Select value={form.wallet_id} onValueChange={(value) => setForm({ ...form, wallet_id: value })}>
                <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>{wallet.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الاتجاه</Label>
              <Select
                value={form.direction}
                onValueChange={(value) =>
                  setForm({ ...form, direction: value, category: value === "in" ? "courier_collection" : "expense" })
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">إيداع / تحصيل</SelectItem>
                  <SelectItem value="out">صرف</SelectItem>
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
                  {CATEGORIES.filter((item) => (form.direction === "in" ? item.value !== "expense" : item.value !== "courier_collection" && item.value !== "capital_in")).map(
                    (item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="tx-amount">المبلغ</Label>
              <Input id="tx-amount" type="number" className="num" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
          </div>

          {form.direction === "out" && form.category === "payee_payment" ? (
            <div>
              <Label>المستفيد</Label>
              <Select value={form.payee_id} onValueChange={(value) => setForm({ ...form, payee_id: value })}>
                <SelectTrigger><SelectValue placeholder="اختر مستفيداً" /></SelectTrigger>
                <SelectContent>
                  {payees.map((payee) => (
                    <SelectItem key={payee.id} value={payee.id}>{payee.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="tx-date">التاريخ</Label>
              <Input id="tx-date" type="date" value={form.tx_date} onChange={(e) => setForm({ ...form, tx_date: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="tx-ref">المرجع</Label>
              <Input id="tx-ref" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="رقم الوصل" />
            </div>
          </div>

          <div>
            <Label htmlFor="tx-note">ملاحظة</Label>
            <Input id="tx-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جارٍ الحفظ…" : "تسجيل"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}