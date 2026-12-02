import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PHONE_ERROR_AR, isValidDzPhone } from "@/lib/phone";
import { createCustomer } from "@/lib/customers-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY = {
  full_name: "",
  phone: "",
  secondary_phone: "",
  wilaya_code: "",
  municipality: "",
  address: "",
  notes: "",
  tags: "",
};

export default function NewCustomerDialog() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const { data: wilayas = [] } = useQuery({
    queryKey: ["wilayas-list"],
    queryFn: async () => (await base44.entities.Wilaya.list({ sort: "code", limit: 100 })).items ?? [],
    staleTime: Infinity,
  });

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!isValidDzPhone(form.phone)) {
      toast.error(PHONE_ERROR_AR);
      return;
    }
    if (!form.full_name.trim() || !form.phone.trim()) {
      toast.error("الاسم ورقم الهاتف مطلوبان");
      return;
    }
    setSaving(true);
    try {
      await createCustomer({ data: {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        secondary_phone: form.secondary_phone.trim(),
        wilaya_code: form.wilaya_code,
        municipality: form.municipality.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
        tags: form.tags
          .split(/[,،]/)
          .map((tag) => tag.trim())
          .filter(Boolean),
      } });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success("تمت إضافة الزبون");
      setForm(EMPTY);
      setOpen(false);
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة الزبون");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-brand-600 hover:bg-brand-700">
          <UserPlus className="h-4 w-4" /> زبون جديد
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>إضافة زبون</DialogTitle>
          <DialogDescription>سجّل زبوناً يدوياً، مثال لزبون يطلب عبر الهاتف أو واتساب.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>الاسم الكامل *</Label>
              <Input value={form.full_name} onChange={(event) => update("full_name", event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الهاتف *</Label>
              <Input dir="ltr" value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="0555 00 00 00" />
            </div>
            <div className="space-y-1.5">
              <Label>هاتف ثانٍ</Label>
              <Input dir="ltr" value={form.secondary_phone} onChange={(event) => update("secondary_phone", event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الولاية</Label>
              <Select value={form.wilaya_code} onValueChange={(value) => update("wilaya_code", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الولاية" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {wilayas.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.code} — {item.name_ar}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>البلدية</Label>
              <Input value={form.municipality} onChange={(event) => update("municipality", event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>العنوان</Label>
              <Input value={form.address} onChange={(event) => update("address", event.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>وسوم</Label>
            <Input value={form.tags} onChange={(event) => update("tags", event.target.value)} placeholder="VIP، جملة" />
          </div>
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea rows={2} value={form.notes} onChange={(event) => update("notes", event.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={saving} className="bg-brand-600 hover:bg-brand-700">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}