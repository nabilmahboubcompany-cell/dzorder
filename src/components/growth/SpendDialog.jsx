import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveAdSpend } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PLATFORMS = [
  { value: "meta", label: "Meta" },
  { value: "tiktok", label: "TikTok" },
  { value: "snapchat", label: "Snapchat" },
  { value: "google", label: "Google" },
  { value: "other", label: "أخرى" },
];

const today = () => new Date().toISOString().slice(0, 10);

export default function SpendDialog({ open, onOpenChange, landings = [], onSaved }) {
  const save = useServerFn(saveAdSpend);
  const [form, setForm] = useState({ platform: "meta", campaign: "", amount: "", spend_date: today(), landing_slug: "", notes: "" });

  useEffect(() => {
    if (open) setForm({ platform: "meta", campaign: "", amount: "", spend_date: today(), landing_slug: "", notes: "" });
  }, [open]);

  const mutation = useMutation({
    mutationFn: (payload) => save({ data: payload }),
    onSuccess: () => {
      toast.success("تم تسجيل الإنفاق");
      onSaved?.();
      onOpenChange(false);
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ الإنفاق"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.campaign.trim()) return toast.error("اكتب اسم الحملة");
    mutation.mutate({
      platform: form.platform,
      campaign: form.campaign.trim(),
      amount: Number(form.amount) || 0,
      spend_date: form.spend_date,
      landing_slug: form.landing_slug,
      notes: form.notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تسجيل إنفاق حملة</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>المنصة</Label>
              <Select value={form.platform} onValueChange={(value) => setForm((prev) => ({ ...prev, platform: value }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spend-date">التاريخ</Label>
              <Input id="spend-date" type="date" value={form.spend_date} onChange={(event) => setForm((prev) => ({ ...prev, spend_date: event.target.value }))} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="spend-campaign">اسم الحملة</Label>
            <Input id="spend-campaign" value={form.campaign} onChange={(event) => setForm((prev) => ({ ...prev, campaign: event.target.value }))} placeholder="مثال: فستان الصيف" required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="spend-amount">المبلغ (دج)</Label>
            <Input id="spend-amount" type="number" min="0" inputMode="numeric" value={form.amount} onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))} placeholder="0" required />
          </div>

          <div className="space-y-1.5">
            <Label>صفحة الهبوط المرتبطة</Label>
            <Select value={form.landing_slug || "none"} onValueChange={(value) => setForm((prev) => ({ ...prev, landing_slug: value === "none" ? "" : value }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون ربط</SelectItem>
                {landings.map((landing) => (
                  <SelectItem key={landing.id} value={landing.slug}>{landing.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">عند الربط تُحسب الطلبات المسلّمة من هذه الصفحة فقط.</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}