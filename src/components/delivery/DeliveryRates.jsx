import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { deleteDeliveryRate, saveDeliveryRate } from "@/lib/delivery-fns";
import { DELIVERY_TYPES, deliveryTypeLabel, formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function DeliveryRates({ rates, companies, wilayas, canWriteDelivery = false }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    delivery_company_id: companies[0]?.id || "",
    wilaya_code: wilayas[0]?.code || "",
    delivery_type: "home",
    price: "",
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["delivery"] });

  const saveMutation = useMutation({
    mutationFn: (payload) => saveDeliveryRate({ data: payload }),
    onSuccess: () => {
      invalidate();
      toast.success("تم حفظ التسعيرة");
      setOpen(false);
      setForm((current) => ({ ...current, price: "" }));
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteDeliveryRate({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("تم حذف التسعيرة");
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const submit = () => {
    const price = Number(form.price);
    if (!form.wilaya_code || !Number.isFinite(price) || price < 0) {
      toast.error("اختر الولاية وأدخل سعراً صحيحاً");
      return;
    }
    saveMutation.mutate({
      delivery_company_id: form.delivery_company_id || null,
      wilaya_code: form.wilaya_code,
      delivery_type: form.delivery_type,
      price,
    });
  };

  return (
    <Card className="border-navy-100">
      <CardHeader className="flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">تسعيرة التوصيل</CardTitle>
        {canWriteDelivery ? <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="gap-1 text-xs text-brand-700"><Plus className="h-3.5 w-3.5" /> تسعيرة</Button> : null}
      </CardHeader>
      <CardContent className="pt-0">
        {rates.length === 0 ? (
          <p className="text-sm text-navy-500">
            أضف تسعيرة لكل ولاية (منزل / مكتب) لكل شركة. تُستخدم للتحقق من سعر التوصيل.
          </p>
        ) : (
          <div className="max-h-64 overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[420px] text-xs">
              <thead className="text-navy-500">
                <tr>
                  <th className="pb-1.5 text-right font-medium">الولاية</th>
                  <th className="pb-1.5 text-right font-medium">النوع</th>
                  <th className="pb-1.5 text-right font-medium">الشركة</th>
                  <th className="pb-1.5 text-right font-medium">السعر</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {rates.map((rate) => (
                  <tr key={rate.id}>
                    <td className="py-1.5 text-navy-700">{rate.wilaya_code} — {rate.wilaya_name}</td>
                    <td className="py-1.5 text-navy-500">{deliveryTypeLabel(rate.delivery_type)}</td>
                    <td className="py-1.5 text-navy-500">{rate.delivery_company_name || "كل الشركات"}</td>
                    <td className="num py-1.5 font-semibold">{formatMoney(rate.price)}</td>
                    {canWriteDelivery ? <td className="py-1.5 text-left"><button type="button" onClick={() => deleteMutation.mutate(rate.id)} className="text-red-400 hover:text-red-600" aria-label="حذف"><Trash2 className="h-3.5 w-3.5" /></button></td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {canWriteDelivery ? <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تسعيرة توصيل</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>شركة التوصيل</Label>
              <Select
                value={form.delivery_company_id || "all"}
                onValueChange={(value) => setForm({ ...form, delivery_company_id: value === "all" ? "" : value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الشركات</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الولاية</Label>
              <Select value={form.wilaya_code} onValueChange={(value) => setForm({ ...form, wilaya_code: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الولاية" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {wilayas.map((wilaya) => (
                    <SelectItem key={wilaya.code} value={wilaya.code}>
                      {wilaya.code} — {wilaya.name_ar}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>نوع التوصيل</Label>
              <Select value={form.delivery_type} onValueChange={(value) => setForm({ ...form, delivery_type: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DELIVERY_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>السعر (دج)</Label>
              <Input type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={saveMutation.isPending}>
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> : null}
    </Card>
  );
}