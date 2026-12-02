import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, Factory, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  deletePurchaseOrder,
  getSuppliersWorkspace,
  receivePurchaseOrder,
} from "@/lib/suppliers-fns";
import { EmptyState, PageHeader, Panel, PanelHeader, StatCard } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import PurchaseOrderDialog from "@/components/suppliers/PurchaseOrderDialog";
import PurchaseOrdersTable from "@/components/suppliers/PurchaseOrdersTable";

export const Route = createFileRoute("/_authed/_app/purchases")({
  component: PurchasesPage,
});

function PurchasesPage() {
  const queryClient = useQueryClient();
  const fetchWorkspace = useServerFn(getSuppliersWorkspace);
  const receive = useServerFn(receivePurchaseOrder);
  const remove = useServerFn(deletePurchaseOrder);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [busyId, setBusyId] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["suppliers-workspace"], queryFn: () => fetchWorkspace() });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["suppliers-workspace"] });

  const receiveMutation = useMutation({
    mutationFn: (id) => {
      setBusyId(id);
      return receive({ data: { id } });
    },
    onSuccess: (result) => {
      toast.success(`تم الاستلام — أُضيفت ${result.received.length} بنود إلى المخزون`);
      setConfirming(null);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر استلام الأمر"),
    onSettled: () => setBusyId(""),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف أمر الشراء");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const orders = data?.orders || [];
  const suppliers = data?.suppliers || [];
  const stats = data?.stats;
  const hasSuppliers = suppliers.some((supplier) => supplier.is_active);

  return (
    <div>
      <PageHeader
        title="أوامر الشراء"
        description="سجّل ما اشتريته من الموردين، وعند الاستلام يدخل المخزون تلقائياً وتُحدَّث التكلفة"
        action={
          <Button
            className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            disabled={!hasSuppliers}
          >
            <Plus className="h-4 w-4" /> أمر شراء جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !hasSuppliers ? (
        <EmptyState
          icon={Factory}
          title="ابدأ بإضافة مورد"
          description="أوامر الشراء تُنشأ لمورد محدّد، أضف مورداً أولاً ثم سجّل مشترياتك."
          action={
            <Button asChild className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600">
              <Link to="/suppliers">
                <Plus className="h-4 w-4" /> إضافة مورد
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="أوامر مفتوحة" value={stats?.openOrders ?? 0} hint="بانتظار الاستلام" icon={ClipboardList} />
            <StatCard label="قيمة قيد التوريد" value={stats?.openValue ?? 0} hint="دج" />
            <StatCard label="مشتريات مستلمة" value={stats?.receivedValue ?? 0} hint="دج" />
            <StatCard label="الموردون" value={stats?.suppliers ?? 0} hint={`${stats?.activeSuppliers ?? 0} نشط`} tone="ink" />
          </div>

          {orders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="لا توجد أوامر شراء بعد"
              description="أنشئ أمر شراء، وعند وصول البضاعة اضغط «استلام» ليُضاف للمخزون."
              action={
                <Button
                  className="h-10 gap-2 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
                  onClick={() => {
                    setEditing(null);
                    setOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> أمر شراء جديد
                </Button>
              }
            />
          ) : (
            <Panel>
              <PanelHeader title="سجل أوامر الشراء" description={`${orders.length} أمر`} />
              <PurchaseOrdersTable
                orders={orders}
                canWrite={!!data?.canWrite}
                busyId={busyId}
                onEdit={(order) => {
                  setEditing(order);
                  setOpen(true);
                }}
                onReceive={(order) => setConfirming(order)}
                onDelete={(order) => deleteMutation.mutate(order.id)}
              />
            </Panel>
          )}
        </>
      )}

      <PurchaseOrderDialog
        open={open}
        onOpenChange={setOpen}
        order={editing}
        products={data?.products || []}
        suppliers={suppliers}
        onSaved={refresh}
      />

      <AlertDialog open={!!confirming} onOpenChange={(value) => (!value ? setConfirming(null) : null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد استلام {confirming?.po_number}</AlertDialogTitle>
            <AlertDialogDescription>
              ستُضاف كميات {confirming?.items_count ?? 0} بنود إلى المخزون مباشرة، وتُحدَّث تكلفة المنتجات بمتوسط مرجّح.
              لا يمكن التراجع عن هذه الخطوة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (confirming) receiveMutation.mutate(confirming.id);
              }}
              disabled={receiveMutation.isPending}
            >
              {receiveMutation.isPending ? "جارٍ الاستلام…" : "تأكيد الاستلام"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}