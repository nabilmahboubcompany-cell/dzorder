import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCoupon, listCoupons, saveCoupon } from "@/lib/coupons-fns";
import { formatMoney } from "@/lib/constants";
import { PageHeader, EmptyState, Panel } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import CouponDialog from "@/components/coupons/CouponDialog";

export const Route = createFileRoute("/_authed/_app/coupons")({
  component: CouponsPage,
});

function CouponsPage() {
  const queryClient = useQueryClient();
  const fetchCoupons = useServerFn(listCoupons);
  const remove = useServerFn(deleteCoupon);
  const save = useServerFn(saveCoupon);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data: coupons = [], isLoading } = useQuery({ queryKey: ["coupons"], queryFn: () => fetchCoupons() });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["coupons"] });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف الكود");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const toggleMutation = useMutation({
    mutationFn: (coupon) =>
      save({
        data: {
          id: coupon.id,
          code: coupon.code,
          description: coupon.description,
          type: coupon.type,
          value: coupon.value,
          min_subtotal: coupon.min_subtotal,
          max_uses: coupon.max_uses,
          expires_at: coupon.expires_at,
          is_active: !coupon.is_active,
        },
      }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error(error?.message || "تعذر التحديث"),
  });

  return (
    <div>
      <PageHeader
        title="كوبونات الخصم"
        description="أكواد يستعملها زبائنك في المتجر وصفحات الهبوط"
        action={
          <Button
            className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> كود جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : coupons.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="لا توجد أكواد خصم بعد"
          description="أنشئ كوداً وشاركه في إعلاناتك لزيادة الطلبات."
          action={
            <Button
              className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> كود جديد
            </Button>
          }
        />
      ) : (
        <Panel>
          <div className="divide-y divide-border">
            {coupons.map((coupon) => (
              <div key={coupon.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                <span
                  className="rounded-md border border-border bg-paper-2 px-2.5 py-1.5 font-mono text-[12.5px] font-bold text-foreground"
                  dir="ltr"
                >
                  {coupon.code}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-foreground">
                    {coupon.type === "percent" ? `خصم ${coupon.value}%` : `خصم ${formatMoney(coupon.value)}`}
                    {!coupon.is_active ? (
                      <span className="ms-2 rounded-full bg-paper-3 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        معطّل
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {coupon.min_subtotal ? `من ${formatMoney(coupon.min_subtotal)} · ` : ""}
                    {coupon.max_uses ? `${coupon.used_count}/${coupon.max_uses} استعمال` : `${coupon.used_count} استعمال`}
                    {coupon.expires_at ? ` · ينتهي ${coupon.expires_at}` : ""}
                    {coupon.description ? ` · ${coupon.description}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Switch checked={coupon.is_active} onCheckedChange={() => toggleMutation.mutate(coupon)} />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-md text-[12px] text-muted-foreground hover:bg-paper-2 hover:text-foreground"
                    onClick={() => {
                      setEditing(coupon);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" /> تعديل
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-md text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => deleteMutation.mutate(coupon.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> حذف
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <CouponDialog open={open} onOpenChange={setOpen} coupon={editing} onSaved={refresh} />
    </div>
  );
}