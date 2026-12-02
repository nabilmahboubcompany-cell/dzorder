import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveDriver } from "@/lib/drivers-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const empty = { name: "", phone: "", vehicle: "", commission_per_delivery: "", notes: "" };

export default function DriverDialog({ open, onOpenChange, driver, onSaved }) {
  const [form, setForm] = useState(empty);
  const save = useServerFn(saveDriver);

  useEffect(() => {
    if (!open) return;
    setForm(
      driver
        ? {
            name: driver.name,
            phone: driver.phone,
            vehicle: driver.vehicle || "",
            commission_per_delivery: String(driver.commission_per_delivery || ""),
            notes: driver.notes || "",
          }
        : empty,
    );
  }, [open, driver]);

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          id: driver?.id || null,
          name: form.name,
          phone: form.phone,
          vehicle: form.vehicle || null,
          commission_per_delivery: Number(form.commission_per_delivery) || 0,
          notes: form.notes || null,
          is_active: driver?.is_active ?? true,
        },
      }),
    onSuccess: () => {
      toast.success(driver ? "تم تحديث السائق" : "تمت إضافة السائق");
      onOpenChange(false);
      onSaved();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{driver ? "تعديل السائق" : "سائق جديد"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>الاسم</Label>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>الهاتف</Label>
              <Input dir="ltr" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>المركبة</Label>
              <Input value={form.vehicle} onChange={(event) => setForm({ ...form, vehicle: event.target.value })} placeholder="دراجة / سيارة" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>عمولة التوصيل (دج)</Label>
            <Input
              type="number"
              min="0"
              value={form.commission_per_delivery}
              onChange={(event) => setForm({ ...form, commission_per_delivery: event.target.value })}
              placeholder="200"
            />
          </div>
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
          <Button
            className="gap-2 bg-brand-600 hover:bg-brand-700"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || form.name.trim().length < 2 || form.phone.trim().length < 8}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}