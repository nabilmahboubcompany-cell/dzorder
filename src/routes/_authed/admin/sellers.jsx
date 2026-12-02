import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Loader2, Search, Store } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminActivateSubscription, adminSetStoreStatus } from "@/lib/admin-fns";
import { formatDate, formatMoney } from "@/lib/constants";
import { AdminEmpty, AdminPageHeader, Chip, ConfirmDialog, Panel, Segmented, TableSkeleton } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authed/admin/sellers")({
  component: AdminSellersPage,
});

const STATUS_OPTIONS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشط" },
  { value: "suspended", label: "موقوف" },
];

function AdminSellersPage() {
  const queryClient = useQueryClient();
  const updateStoreStatus = useServerFn(adminSetStoreStatus);
  const activateSubscription = useServerFn(adminActivateSubscription);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [activateTarget, setActivateTarget] = useState(null);
  const [planId, setPlanId] = useState("");
  const [months, setMonths] = useState("1");
  const [activateNote, setActivateNote] = useState("");
  const [activating, setActivating] = useState(false);

  const { data: stores = [], isLoading } = useQuery({
    queryKey: ["admin-stores"],
    queryFn: async () => (await base44.entities.Store.list({ sort: "-created_date", limit: 200 })).items ?? [],
  });

  const { data: plans = [] } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () =>
      (await base44.entities.SubscriptionPlan.filter({ is_active: true }, { sort: "sort_order", limit: 20 })).items ?? [],
  });

  const openActivate = (store) => {
    setActivateTarget(store);
    setPlanId("");
    setMonths("1");
    setActivateNote("");
  };

  const confirmActivate = async () => {
    if (!activateTarget || !planId) {
      toast.error("اختر الخطة أولاً");
      return;
    }
    setActivating(true);
    try {
      await activateSubscription({
        data: {
          store_id: activateTarget.id,
          plan_id: planId,
          months: Number(months) || 1,
          note: activateNote.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-stores"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success(`تم تفعيل «${activateTarget.name}» بنجاح`);
      setActivateTarget(null);
    } catch (error) {
      toast.error(error?.message || "تعذر تفعيل الاشتراك");
    } finally {
      setActivating(false);
    }
  };

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return stores.filter((store) => {
      if (status === "active" && store.is_suspended) return false;
      if (status === "suspended" && !store.is_suspended) return false;
      if (!term) return true;
      return `${store.name} ${store.slug} ${store.phone}`.toLowerCase().includes(term);
    });
  }, [stores, search, status]);

  const suspendedCount = stores.filter((store) => store.is_suspended).length;

  const confirmToggle = async () => {
    if (!target) return;
    setPending(true);
    try {
      await updateStoreStatus({ data: { store_id: target.id, suspend: !target.is_suspended, note: note.trim() || undefined } });
      await queryClient.invalidateQueries({ queryKey: ["admin-stores"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
      toast.success(target.is_suspended ? "تم إعادة تفعيل المتجر" : "تم تعليق المتجر");
      setTarget(null);
      setNote("");
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ العملية");
    } finally {
      setPending(false);
    }
  };

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("تم النسخ");
    } catch {
      toast.error("تعذر النسخ");
    }
  };

  const actions = (store) => (
    <div className="flex items-center justify-end gap-1">
      <Button
        size="sm"
        variant="ghost"
        className="h-8 px-2 text-xs font-semibold text-primary hover:text-primary"
        onClick={() => openActivate(store)}
      >
        تفعيل الخطة
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className={store.is_suspended ? "h-8 px-2 text-xs font-semibold text-primary hover:text-primary" : "h-8 px-2 text-xs font-semibold text-destructive hover:text-destructive"}
        onClick={() => {
          setNote("");
          setTarget(store);
        }}
      >
        {store.is_suspended ? "إعادة تفعيل" : "إيقاف المتجر"}
      </Button>
    </div>
  );

  return (
    <div>
      <AdminPageHeader
        title="البائعون"
        description="كل متجر على المنصة: الحالة، الباقة، وبيانات التواصل."
        badge={<Chip tone="neutral" dot={false}>{stores.length} متجر</Chip>}
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="بحث بالاسم أو الرابط أو الهاتف…"
            className="h-10 pe-9"
          />
        </div>
        <Segmented options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        <span className="ms-auto text-[12px] text-muted-foreground">
          <span className="num font-semibold text-foreground">{visible.length}</span> نتيجة
          {suspendedCount ? <span className="ms-2 text-red-600">· {suspendedCount} موقوف</span> : null}
        </span>
      </div>

      <Panel className="overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={7} />
        ) : visible.length === 0 ? (
          <AdminEmpty
            icon={Store}
            title={search ? `لا نتائج لـ «${search}»` : "لا متاجر في هذا التصنيف"}
            description={search ? "جرّب اسماً آخر أو امسح البحث." : "ستظهر المتاجر هنا بعد تسجيل البائعين."}
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  مسح البحث
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="hidden w-full text-right md:table">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">المتجر</th>
                  <th className="px-4 py-2.5 font-medium">الرابط</th>
                  <th className="px-4 py-2.5 font-medium">الهاتف</th>
                  <th className="px-4 py-2.5 font-medium">الباقة</th>
                  <th className="px-4 py-2.5 font-medium">التسجيل</th>
                  <th className="px-4 py-2.5 font-medium">الحالة</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((store) => (
                  <tr key={store.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
                          {store.name.slice(0, 1)}
                        </span>
                        <p className="truncate text-[13.5px] font-semibold text-foreground">{store.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/shop/${store.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-primary"
                          dir="ltr"
                        >
                          /shop/{store.slug}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copy(`${window.location.origin}/shop/${store.slug}`)}
                          aria-label="نسخ الرابط"
                          className="text-muted-foreground/60 hover:text-foreground"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="num px-4 py-3 text-[12.5px] text-muted-foreground" dir="ltr">{store.phone || "—"}</td>
                    <td className="px-4 py-3">
                      <Chip tone="neutral" dot={false}>{store.plan_name || "بدون باقة"}</Chip>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{formatDate(store.created_date)}</td>
                    <td className="px-4 py-3">
                      <Chip tone={store.is_suspended ? "danger" : "emerald"}>{store.is_suspended ? "موقوف" : "نشط"}</Chip>
                    </td>
                    <td className="px-4 py-3 text-left">{actions(store)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <div className="divide-y divide-border md:hidden">
              {visible.map((store) => (
                <div key={store.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
                        {store.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-foreground">{store.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground" dir="ltr">/shop/{store.slug}</p>
                      </div>
                    </div>
                    <Chip tone={store.is_suspended ? "danger" : "emerald"}>{store.is_suspended ? "موقوف" : "نشط"}</Chip>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
                    <span className="num" dir="ltr">{store.phone || "—"}</span>
                    <span>·</span>
                    <span>{store.plan_name || "بدون باقة"}</span>
                    <span>·</span>
                    <span>{formatDate(store.created_date)}</span>
                  </div>
                  <div className="mt-2 flex justify-end">{actions(store)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={target?.is_suspended ? "إعادة تفعيل المتجر" : "إيقاف المتجر"}
        description={
          target
            ? target.is_suspended
              ? `سيُعاد تفعيل «${target.name}» ويستطيع استقبال الطلبات فوراً.`
              : `سيُوقف «${target.name}» عن استقبال الطلبات، ويُبلَّغ صاحبه بإشعار فوري.`
            : ""
        }
        confirmLabel={target?.is_suspended ? "إعادة التفعيل" : "إيقاف المتجر"}
        tone={target?.is_suspended ? "primary" : "danger"}
        pending={pending}
        onConfirm={confirmToggle}
        note={note}
        onNoteChange={setNote}
        notePlaceholder="سبب الإيقاف (يظهر للبائع في الإشعار)…"
      />

      <Dialog
        open={!!activateTarget}
        onOpenChange={(open) => {
          if (!open) setActivateTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تفعيل اشتراك «{activateTarget?.name}»</DialogTitle>
            <DialogDescription>
              اختر الخطة والمدة. يُفعَّل الحساب فوراً وتُطبَّق مميزات وحدود الخطة على المتجر.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>الخطة</Label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الخطة" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} — {plan.price_monthly ? `${formatMoney(plan.price_monthly)} / شهر` : "مجانية"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>المدة (أشهر)</Label>
              <Select value={months} onValueChange={setMonths}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 3, 6, 12].map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {value} {value === 1 ? "شهر" : "أشهر"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>ملاحظة (اختياري)</Label>
              <Input
                value={activateNote}
                onChange={(event) => setActivateNote(event.target.value)}
                placeholder="مثال: دفع عبر واتساب — وصل رقم 1234"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setActivateTarget(null)}>
              إلغاء
            </Button>
            <Button onClick={confirmActivate} disabled={activating || !planId}>
              {activating ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تفعيل الحساب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}