import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, CreditCard, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminSetPlanActive } from "@/lib/admin-fns";
import { formatMoney } from "@/lib/constants";
import { PLAN_LIMITS, featureLabel, planLimitValue } from "@/lib/plan-features";
import { AdminEmpty, AdminPageHeader, Chip, Panel, TableSkeleton } from "@/components/admin/kit";
import PlanEditorDialog from "@/components/admin/PlanEditorDialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authed/admin/plans")({
  component: AdminPlansPage,
});

function AdminPlansPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const setPlanActive = useServerFn(adminSetPlanActive);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: async () => (await base44.entities.SubscriptionPlan.list({ sort: "sort_order", limit: 50 })).items ?? [],
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-plans"] });

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (plan) => {
    setEditing(plan);
    setOpen(true);
  };

  const toggleActive = async (plan) => {
    try {
      await setPlanActive({ data: { plan_id: plan.id, is_active: !plan.is_active } });
      await refresh();
      toast.success(plan.is_active ? "أُوقفت الباقة" : "فُعّلت الباقة");
    } catch (error) {
      toast.error(error?.message || "تعذر التحديث");
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="الباقات"
        description="حدّد لكل باقة ميزاتها وأرقامها — تظهر مباشرة للبائعين."
        badge={<Chip tone="neutral" dot={false}>{plans.length} باقة</Chip>}
        action={
          <Button className="gap-2" onClick={openNew}>
            <Plus className="h-4 w-4" /> باقة جديدة
          </Button>
        }
      />

      {isLoading ? (
        <Panel>
          <TableSkeleton rows={4} />
        </Panel>
      ) : plans.length === 0 ? (
        <Panel>
          <AdminEmpty
            icon={CreditCard}
            title="لا باقات بعد"
            description="أنشئ أول باقة ليتمكن البائعون من الاشتراك."
            action={
              <Button size="sm" className="gap-2" onClick={openNew}>
                <Plus className="h-4 w-4" /> باقة جديدة
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <Panel key={plan.id} className={`flex flex-col p-5 ${plan.is_active ? "" : "opacity-80"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-[17px] font-semibold text-foreground">{plan.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">/{plan.slug}</p>
                </div>
                <Chip tone={plan.is_active ? "emerald" : "neutral"}>{plan.is_active ? "مفعّلة" : "موقوفة"}</Chip>
              </div>

              <p className="num mt-4 font-display text-[32px] font-bold leading-none text-foreground">
                {plan.price_monthly ? formatMoney(plan.price_monthly) : "مجاناً"}
              </p>
              {plan.price_monthly ? <p className="mt-1 text-[11.5px] text-muted-foreground">شهرياً · {formatMoney(plan.price_yearly || 0)} سنوياً</p> : null}
              {plan.description ? <p className="mt-2 text-[11.5px] leading-5 text-muted-foreground">{plan.description}</p> : null}

              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[12px]">
                {PLAN_LIMITS.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-1">
                    <dt className="truncate text-muted-foreground">{item.label}</dt>
                    <dd className="num font-semibold text-foreground">
                      {planLimitValue(plan, item.key) || "∞"}
                    </dd>
                  </div>
                ))}
              </dl>

              <ul className="mt-3 space-y-1.5">
                {(plan.features || []).slice(0, 4).map((feature) => (
                  <li key={feature} className="flex items-start gap-1.5 text-[12.5px] text-muted-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="line-clamp-1">{featureLabel(feature)}</span>
                  </li>
                ))}
                {(plan.features || []).length > 4 ? (
                  <li className="text-[11px] text-muted-foreground">+{plan.features.length - 4} ميزات أخرى</li>
                ) : null}
              </ul>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <Switch checked={!!plan.is_active} onCheckedChange={() => toggleActive(plan)} />
                  متاحة للبيع
                </label>
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openEdit(plan)}>
                  تعديل
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      )}

      <PlanEditorDialog
        open={open}
        onOpenChange={setOpen}
        plan={editing}
        defaultSort={plans.length + 1}
        onSaved={refresh}
      />
    </div>
  );
}