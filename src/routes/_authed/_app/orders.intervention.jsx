import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock3, Loader2, PhoneOff, RotateCcw, ShoppingBag, XCircle } from "lucide-react";
import { getInterventionQueue, reassignStalledOrders, retryOrderConfirmation } from "@/lib/order-ops-fns";
import { assignOrders } from "@/lib/orders-fns";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import InterventionCard from "@/components/orders/InterventionCard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/_app/orders/intervention")({
  component: InterventionPage,
});

const SECTIONS = [
  { key: "rejected", title: "طلبات مرفوضة", icon: XCircle, tone: "text-red-600" },
  { key: "no_answer", title: "بلا جواب", icon: PhoneOff, tone: "text-navy-500" },
  { key: "stalled", title: "راكدة (بلا تغيير 24 ساعة)", icon: Clock3, tone: "text-amber-600" },
];

function InterventionPage() {
  const queryClient = useQueryClient();
  const autoRan = useRef(false);

  const { data, isLoading } = useQuery({
    queryKey: ["intervention-queue"],
    queryFn: () => getInterventionQueue(),
    refetchOnWindowFocus: true,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["intervention-queue"] });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["confirmation-board"] });
  };

  const retry = useMutation({
    mutationFn: (payload) => retryOrderConfirmation({ data: payload }),
    onSuccess: () => {
      refresh();
      toast.success("أُعيد الطلب إلى قائمة التأكيد");
    },
    onError: (error) => toast.error(error?.message || "تعذر إعادة المحاولة"),
  });

  const assign = useMutation({
    mutationFn: (payload) => assignOrders({ data: payload }),
    onSuccess: () => {
      refresh();
      toast.success("تم إعادة الإسناد");
    },
    onError: (error) => toast.error(error?.message || "تعذر الإسناد"),
  });

  const rotate = useMutation({
    mutationFn: () => reassignStalledOrders({ data: {} }),
    onSuccess: (result) => {
      refresh();
      if (result?.reassigned) toast.success(`أُعيد إسناد ${result.reassigned} طلب راكد بالتناوب`);
    },
    onError: (error) => toast.error(error?.message || "تعذر إعادة إسناد الطلبات الراكدة"),
  });

  // إعادة إسناد آلية للطلبات الراكدة عند فتح الطابور (مرة لكل زيارة).
  useEffect(() => {
    if (autoRan.current) return;
    if (!data?.can_write) return;
    if ((data?.counts?.stalled ?? 0) === 0) return;
    autoRan.current = true;
    rotate.mutate();
  }, [data?.can_write, data?.counts?.stalled]);

  const assignees = data?.assignees ?? [];
  const busy = retry.isPending || assign.isPending || rotate.isPending;

  return (
    <div>
      <PageHeader
        title="طابور التدخل"
        description="الطلبات التي تحتاج متابعة: مرفوضة، بلا جواب، وراكدة بلا تغيير حالة 24 ساعة"
        action={
          <>
            <Button variant="outline" className="gap-2" disabled={rotate.isPending} onClick={() => rotate.mutate()}>
              {rotate.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              إعادة إسناد الراكدة
            </Button>
            <Link to="/orders">
              <Button variant="outline" className="gap-2">
                <ShoppingBag className="h-4 w-4" /> كل الطلبات
              </Button>
            </Link>
          </>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {SECTIONS.map((section) => {
            const rows = data?.[section.key] ?? [];
            return (
              <section key={section.key} className="rounded-lg border border-border bg-paper-2/40 p-3">
                <h2 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-foreground">
                  <section.icon className={`h-4 w-4 ${section.tone}`} /> {section.title}
                  <span className="num rounded-full bg-card px-1.5 py-0.5 text-[10.5px] text-muted-foreground">
                    {rows.length}
                  </span>
                </h2>
                {rows.length === 0 ? (
                  <EmptyState icon={section.icon} title="لا شيء هنا" description="لا طلبات في هذا التصنيف حالياً." />
                ) : (
                  <div className="space-y-2">
                    {rows.map((order) => (
                      <InterventionCard
                        key={order.id}
                        order={order}
                        kind={section.key}
                        assignees={assignees}
                        canWrite={!!data?.can_write}
                        busy={busy}
                        onRetry={(item) => retry.mutate({ order_id: item.id })}
                        onAssign={(item, memberId) => assign.mutate({ order_ids: [item.id], member_id: memberId })}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}