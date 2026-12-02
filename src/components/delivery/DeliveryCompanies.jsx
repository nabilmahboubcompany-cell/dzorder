import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { saveDeliveryCompany } from "@/lib/delivery-fns";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EMPTY = { name: "", phone: "", base_price: 500, return_price: 250, is_active: true };

export default function DeliveryCompanies({ companies, owedByCompany = {}, canWriteDelivery = false, canReadFinance = false }) {
  const queryClient = useQueryClient();
  const saveCompany = useServerFn(saveDeliveryCompany);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (company) => {
    setEditing(company);
    setForm({
      name: company.name || "",
      phone: company.phone || "",
      base_price: company.base_price ?? 500,
      return_price: company.return_price ?? 250,
      is_active: company.is_active !== false,
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("اسم الشركة مطلوب");
      return;
    }
    setSaving(true);
    try {
      await saveCompany({
        data: {
          id: editing?.id || null,
          name: form.name.trim(),
          phone: form.phone,
          base_price: Number(form.base_price) || 0,
          return_price: Number(form.return_price) || 0,
          is_active: form.is_active,
        },
      });
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
      toast.success("تم الحفظ");
      setOpen(false);
    } catch (error) {
      toast.error(error?.message || "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-navy-100">
      <CardHeader className="flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">شركات التوصيل</CardTitle>
        {canWriteDelivery ? <Button variant="ghost" size="sm" onClick={openNew} className="gap-1 text-xs text-brand-700"><Plus className="h-3.5 w-3.5" /> إضافة</Button> : null}
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        {companies.length === 0 ? (
          <p className="text-sm text-navy-500">أضف شركة توصيل لتبدأ.</p>
        ) : (
          companies.map((company) => (
            <div key={company.id} className="rounded-xl border border-navy-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy-900">{company.name}</p>
                {canWriteDelivery ? <button type="button" onClick={() => openEdit(company)} className="text-navy-400 hover:text-brand-700" aria-label="تعديل"><Pencil className="h-3.5 w-3.5" /></button> : null}
              </div>
              <p className="mt-1 text-[11px] text-navy-400">
                توصيل {formatMoney(company.base_price)} — إرجاع {formatMoney(company.return_price)}
                {company.phone ? ` — ${company.phone}` : ""}
                {company.is_active === false ? " — موقوفة" : ""}
              </p>
              {canReadFinance ? <p className="num mt-1 text-[11px] font-semibold text-amber-700">مستحق: {formatMoney(owedByCompany[company.name] || 0)}</p> : null}
            </div>
          ))
        )}
      </CardContent>

      {canWriteDelivery ? <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل شركة التوصيل" : "شركة توصيل جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>الاسم</Label>
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Yalidine" />
            </div>
            <div className="space-y-1.5">
              <Label>الهاتف</Label>
              <Input dir="ltr" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>سعر التوصيل</Label>
                <Input type="number" value={form.base_price} onChange={(event) => setForm({ ...form, base_price: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>سعر الإرجاع</Label>
                <Input type="number" value={form.return_price} onChange={(event) => setForm({ ...form, return_price: event.target.value })} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2.5">
              <span className="text-sm text-navy-700">نشطة</span>
              <Switch checked={form.is_active} onCheckedChange={(value) => setForm({ ...form, is_active: value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button className="bg-brand-600 hover:bg-brand-700" onClick={save} disabled={saving}>
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> : null}
    </Card>
  );
}