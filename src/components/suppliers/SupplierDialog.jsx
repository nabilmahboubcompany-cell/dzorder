import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveSupplier } from "@/lib/suppliers-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TERMS = [
  { value: "cash", label: "دفع فوري" },
  { value: "net_7", label: "أجل 7 أيام" },
  { value: "net_15", label: "أجل 15 يوم" },
  { value: "net_30", label: "أجل 30 يوم" },
  { value: "net_60", label: "أجل 60 يوم" },
];

const empty = {
  name: "",
  contact_name: "",
  phone: "",
  email: "",
  wilaya_name: "",
  address: "",
  payment_terms: "cash",
  lead_time_days: "",
  notes: "",
  is_active: true,
};

export default function SupplierDialog({ open, onOpenChange, supplier, onSaved }) {
  const [form, setForm] = useState(empty);
  const save = useServerFn(saveSupplier);

  useEffect(() => {
    if (!open) return;
    setForm(
      supplier
        ? {
            name: supplier.name,
            contact_name: supplier.contact_name,
            phone: supplier.phone,
            email: supplier.email,
            wilaya_name: supplier.wilaya_name,
            address: supplier.address,
            payment_terms: supplier.payment_terms || "cash",
            lead_time_days: supplier.lead_time_days ? String(supplier.lead_time_days) : "",
            notes: supplier.notes,
            is_active: supplier.is_active,
          }
        : empty,
    );
  }, [open, supplier]);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: supplier?.id || null,
          name: form.name,
          contact_name: form.contact_name,
          phone: form.phone,
          email: form.email,
          wilaya_name: form.wilaya_name,
          address: form.address,
          payment_terms: form.payment_terms,
          lead_time_days: Number(form.lead_time_days) || 0,
          notes: form.notes,
          is_active: form.is_active,
        },
      }),
    onSuccess: () => {
      toast.success(supplier ? "تم تحديث المورد" : "تمت إضافة المورد");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر حفظ المورد"),
  });

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{supplier ? "تعديل المورد" : "مورد جديد"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>اسم المورد</Label>
            <Input value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="مثال: مصنع النور للأحذية" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>اسم المسؤول</Label>
              <Input value={form.contact_name} onChange={(event) => set("contact_name", event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الهاتف</Label>
              <Input dir="ltr" value={form.phone} onChange={(event) => set("phone", event.target.value)} placeholder="0550 00 00 00" />
            </div>
            <div className="space-y-1.5">
              <Label>البريد الإلكتروني</Label>
              <Input dir="ltr" value={form.email} onChange={(event) => set("email", event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الولاية</Label>
              <Input value={form.wilaya_name} onChange={(event) => set("wilaya_name", event.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>العنوان</Label>
            <Input value={form.address} onChange={(event) => set("address", event.target.value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>شروط الدفع</Label>
              <Select value={form.payment_terms} onValueChange={(value) => set("payment_terms", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TERMS.map((term) => (
                    <SelectItem key={term.value} value={term.value}>
                      {term.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>مدة التوريد (أيام)</Label>
              <Input
                type="number"
                min="0"
                value={form.lead_time_days}
                onChange={(event) => set("lead_time_days", event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Input value={form.notes} onChange={(event) => set("notes", event.target.value)} />
          </div>

          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
            <div>
              <p className="text-[12.5px] font-medium text-foreground">مورد نشط</p>
              <p className="text-[11px] text-muted-foreground">الموردون المعطّلون لا يظهرون عند إنشاء أمر شراء</p>
            </div>
            <Switch checked={form.is_active} onCheckedChange={(value) => set("is_active", value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || form.name.trim().length < 2}>
            {mutation.isPending ? "جارٍ الحفظ…" : "حفظ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}