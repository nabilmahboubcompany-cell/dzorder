import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeftRight, Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import {
  deleteStockLocation,
  saveStockLocation,
  setLocationStock,
  transferBetweenLocations,
} from "@/lib/store-settings-fns";
import { formatNumber } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const emptyLocation = { id: "", name: "", city: "", address: "" };

export default function StockLocationsTab({ hub, refresh }) {
  const saveLocation = useServerFn(saveStockLocation);
  const removeLocation = useServerFn(deleteStockLocation);
  const setStock = useServerFn(setLocationStock);
  const transfer = useServerFn(transferBetweenLocations);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyLocation);
  const [busy, setBusy] = useState("");
  const [stockForm, setStockForm] = useState({ location_id: "", product_id: "", quantity: "" });
  const [move, setMove] = useState({ from_id: "", to_id: "", product_id: "", quantity: "", reason: "" });

  const locations = hub?.locations ?? [];
  const products = hub?.products ?? [];
  const levels = hub?.levels ?? [];

  const byLocation = useMemo(() => {
    const map = new Map();
    levels.forEach((row) => {
      const list = map.get(row.location_id) || [];
      list.push(row);
      map.set(row.location_id, list);
    });
    return map;
  }, [levels]);

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      await fn();
      refresh();
      toast.success(message);
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ الإجراء");
    } finally {
      setBusy("");
    }
  };

  const submitLocation = async () => {
    if (form.name.trim().length < 2) {
      toast.error("اسم الموقع إلزامي");
      return;
    }
    await run(
      "location",
      () => saveLocation({ data: { id: form.id || null, name: form.name, city: form.city, address: form.address } }),
      form.id ? "تم تحديث الموقع" : "تمت إضافة الموقع",
    );
    setOpen(false);
    setForm(emptyLocation);
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="مواقع المخزون"
          description={`${locations.length} موقع`}
          action={
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setForm(emptyLocation);
                setOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> إضافة موقع
            </Button>
          }
        />
        <div className="divide-y divide-border">
          {locations.map((row) => {
            const rows = byLocation.get(row.id) || [];
            const total = rows.reduce((sum, item) => sum + item.quantity, 0);
            return (
              <div key={row.id} className="px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-foreground">
                        {row.name}
                        {row.is_default ? <span className="ms-2 chip-neutral rounded-full px-2 py-0.5 text-[10px]">افتراضي</span> : null}
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {[row.city, row.address].filter(Boolean).join(" · ") || "بدون عنوان"}
                      </p>
                      <p className="num mt-1 text-[11.5px] text-muted-foreground">
                        {rows.length} صنف · {formatNumber(total)} وحدة
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      disabled={busy === row.id || row.is_default}
                      onClick={() => run(row.id, () => removeLocation({ data: { id: row.id } }), "تم حذف الموقع")}
                    >
                      {busy === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                {rows.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rows.slice(0, 8).map((level) => (
                      <span key={level.id} className="rounded-full border border-border bg-paper-2/50 px-2 py-0.5 text-[10.5px] text-muted-foreground">
                        {level.product_name} · <span className="num">{formatNumber(level.quantity)}</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="رصيد لكل موقع" description="تسجيل كمية صنف داخل موقع محدد" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="space-y-1.5">
              <Label className="text-[12px]">الموقع</Label>
              <Select value={stockForm.location_id} onValueChange={(value) => setStockForm({ ...stockForm, location_id: value })}>
                <SelectTrigger><SelectValue placeholder="اختر الموقع" /></SelectTrigger>
                <SelectContent>
                  {locations.map((row) => (
                    <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">الصنف</Label>
              <Select value={stockForm.product_id} onValueChange={(value) => setStockForm({ ...stockForm, product_id: value })}>
                <SelectTrigger><SelectValue placeholder="اختر الصنف" /></SelectTrigger>
                <SelectContent>
                  {products.map((row) => (
                    <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">الكمية في هذا الموقع</Label>
              <Input
                type="number"
                min="0"
                value={stockForm.quantity}
                onChange={(event) => setStockForm({ ...stockForm, quantity: event.target.value })}
                dir="ltr"
              />
            </div>
            <Button
              className="w-full"
              disabled={busy === "stock" || !stockForm.location_id || !stockForm.product_id || stockForm.quantity === ""}
              onClick={() =>
                run(
                  "stock",
                  () =>
                    setStock({
                      data: {
                        location_id: stockForm.location_id,
                        product_id: stockForm.product_id,
                        quantity: Number(stockForm.quantity) || 0,
                      },
                    }),
                  "تم حفظ رصيد الموقع",
                )
              }
            >
              {busy === "stock" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ الرصيد
            </Button>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              رصيد المتجر الظاهر للزبون يُدار من صفحة المنتج، وأرصدة المواقع هنا لتوزيع المخزون داخليًا.
            </p>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="تحويل بين المواقع" description="مع سبب وسجل حركات" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-2">
              <Select value={move.from_id} onValueChange={(value) => setMove({ ...move, from_id: value })}>
                <SelectTrigger><SelectValue placeholder="من موقع" /></SelectTrigger>
                <SelectContent>
                  {locations.map((row) => (
                    <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={move.to_id} onValueChange={(value) => setMove({ ...move, to_id: value })}>
                <SelectTrigger><SelectValue placeholder="إلى موقع" /></SelectTrigger>
                <SelectContent>
                  {locations.map((row) => (
                    <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Select value={move.product_id} onValueChange={(value) => setMove({ ...move, product_id: value })}>
              <SelectTrigger><SelectValue placeholder="اختر الصنف" /></SelectTrigger>
              <SelectContent>
                {products.map((row) => (
                  <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="1"
                placeholder="الكمية"
                dir="ltr"
                value={move.quantity}
                onChange={(event) => setMove({ ...move, quantity: event.target.value })}
              />
              <Input
                placeholder="سبب التحويل"
                maxLength={160}
                value={move.reason}
                onChange={(event) => setMove({ ...move, reason: event.target.value })}
              />
            </div>
            <Button
              className="w-full gap-2"
              variant="outline"
              disabled={
                busy === "move" ||
                !move.from_id ||
                !move.to_id ||
                !move.product_id ||
                !(Number(move.quantity) > 0) ||
                move.reason.trim().length < 2
              }
              onClick={() =>
                run(
                  "move",
                  async () => {
                    await transfer({
                      data: {
                        from_id: move.from_id,
                        to_id: move.to_id,
                        product_id: move.product_id,
                        quantity: Number(move.quantity),
                        reason: move.reason,
                      },
                    });
                    setMove({ from_id: move.from_id, to_id: move.to_id, product_id: "", quantity: "", reason: "" });
                  },
                  "تم التحويل بين الموقعين",
                )
              }
            >
              {busy === "move" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeftRight className="h-4 w-4" />} تنفيذ التحويل
            </Button>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="سجل حركات التحويل" description="آخر 40 حركة بين المواقع" />
        <div className="divide-y divide-border">
          {(hub?.movements ?? []).length === 0 ? (
            <p className="p-5 text-[12.5px] text-muted-foreground">لا توجد حركات بعد.</p>
          ) : (
            (hub?.movements ?? []).map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12px] sm:px-5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{row.product_name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{row.reason}</p>
                </div>
                <div className="shrink-0 text-end">
                  <p className="num font-semibold text-foreground">{formatNumber(row.quantity)}</p>
                  <p className="num text-[10.5px] text-muted-foreground">{row.transfer_ref}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{form.id ? "تعديل الموقع" : "إضافة موقع"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-[12px]">اسم الموقع *</Label>
              <Input value={form.name} maxLength={60} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">المدينة</Label>
              <Input value={form.city} maxLength={60} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">العنوان</Label>
              <Input value={form.address} maxLength={200} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={submitLocation} disabled={busy === "location"}>
              {busy === "location" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}