import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Factory, Loader2, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteSupplier, getSuppliersWorkspace } from "@/lib/suppliers-fns";
import { formatMoney } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader, StatCard } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import SupplierDialog from "@/components/suppliers/SupplierDialog";

export const Route = createFileRoute("/_authed/_app/suppliers")({
  component: SuppliersPage,
});

const TERMS = { cash: "دفع فوري", net_7: "أجل 7 أيام", net_15: "أجل 15 يوم", net_30: "أجل 30 يوم", net_60: "أجل 60 يوم" };

function SuppliersPage() {
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getSuppliersWorkspace);
  const remove = useServerFn(deleteSupplier);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["suppliers-workspace"], queryFn: () => fetchWorkspace() });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["suppliers-workspace"] });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف المورد");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const suppliers = data?.suppliers || [];
  const stats = data?.stats;

  return (
    <div>
      <PageHeader
        title="الموردون"
        description="سجل الموردين وشروط الدفع ومدة التوريد لكل واحد منهم"
        action={
          <Button
            className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> مورد جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="الموردون" value={stats?.suppliers ?? 0} hint={`${stats?.activeSuppliers ?? 0} نشط`} icon={Factory} />
            <StatCard label="أوامر شراء مفتوحة" value={stats?.openOrders ?? 0} hint="بانتظار الاستلام" />
            <StatCard label="قيمة قيد التوريد" value={formatMoney(stats?.openValue ?? 0)} />
            <StatCard label="مشتريات مستلمة" value={formatMoney(stats?.receivedValue ?? 0)} tone="ink" />
          </div>

          {suppliers.length === 0 ? (
            <EmptyState
              icon={Factory}
              title="لا يوجد موردون بعد"
              description="أضف مورديك لتسجيل أوامر الشراء واستلام البضاعة في المخزون."
              action={
                <Button
                  className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                  onClick={() => {
                    setEditing(null);
                    setOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> مورد جديد
                </Button>
              }
            />
          ) : (
            <Panel>
              <PanelHeader title="قائمة الموردين" description={`${suppliers.length} مورد`} />
              <div className="divide-y divide-border">
                {suppliers.map((supplier) => (
                  <div key={supplier.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-paper-2 text-[12px] font-bold text-foreground">
                      {supplier.name.slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {supplier.name}
                        {!supplier.is_active ? (
                          <span className="ms-2 rounded-full bg-paper-3 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            معطّل
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                        {supplier.phone ? (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Phone className="h-3 w-3" /> {supplier.phone}
                          </span>
                        ) : null}
                        <span>{TERMS[supplier.payment_terms] || supplier.payment_terms}</span>
                        {supplier.lead_time_days ? <span>توريد {supplier.lead_time_days} يوم</span> : null}
                        {supplier.wilaya_name ? <span>{supplier.wilaya_name}</span> : null}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="num text-[12.5px] font-semibold text-foreground">{formatMoney(supplier.total_purchased)}</p>
                      <p className="text-[11px] text-muted-foreground">{supplier.orders_count} أمر شراء</p>
                    </div>
                    {data?.canWrite ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 gap-1.5 rounded-md text-[12px] text-muted-foreground hover:bg-paper-2 hover:text-foreground"
                          onClick={() => {
                            setEditing(supplier);
                            setOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" /> تعديل
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 rounded-md p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => deleteMutation.mutate(supplier.id)}
                          aria-label="حذف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <Switch checked={supplier.is_active} disabled />
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </>
      )}

      <SupplierDialog open={open} onOpenChange={setOpen} supplier={editing} onSaved={refresh} />
    </div>
  );
}