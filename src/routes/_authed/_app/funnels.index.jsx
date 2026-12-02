import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { GitBranch, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { deleteFunnel, listFunnels, listOffers } from "@/lib/funnel-fns";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import FunnelCard from "@/components/funnel/FunnelCard";
import CreateFunnelDialog from "@/components/funnel/CreateFunnelDialog";
import OffersPanel from "@/components/funnel/OffersPanel";

export const Route = createFileRoute("/_authed/_app/funnels/")({
  component: FunnelsPage,
});

function FunnelsPage() {
  const queryClient = useQueryClient();
  const fetchFunnels = useServerFn(listFunnels);
  const fetchOffers = useServerFn(listOffers);
  const remove = useServerFn(deleteFunnel);
  const [open, setOpen] = useState(false);

  const { data: funnels = [], isLoading } = useQuery({ queryKey: ["funnels"], queryFn: () => fetchFunnels() });
  const { data: offers } = useQuery({ queryKey: ["funnel-offers"], queryFn: () => fetchOffers() });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["funnels"] });
    queryClient.invalidateQueries({ queryKey: ["funnel-offers"] });
  };

  const deleteMutation = useMutation({
    mutationFn: (id) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("تم حذف المسار");
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  return (
    <div>
      <PageHeader
        title="مسارات التحويل"
        description="اجمع الصفحة وإتمام الطلب والعرض الإضافي في مسار واحد قابل للنشر والقياس."
        action={
          <Button className="gap-1.5" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> مسار جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid min-h-[30vh] place-items-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : funnels.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="لا يوجد مسار بعد"
          description="ابدأ بمسار من ثلاث خطوات: صفحة هبوط، إتمام الطلب، ثم صفحة الشكر."
          action={
            <Button className="gap-1.5" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> إنشاء أول مسار
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {funnels.map((funnel) => (
            <FunnelCard
              key={funnel.id}
              funnel={funnel}
              busy={deleteMutation.isPending}
              onDelete={(item) => deleteMutation.mutate(item.id)}
            />
          ))}
        </div>
      )}

      <div className="mt-8">
        <h2 className="mb-3 font-display text-[15px] font-semibold text-foreground">العروض التي تزيد قيمة الطلب</h2>
        {offers ? <OffersPanel offers={offers} onRefresh={refresh} /> : null}
      </div>

      <CreateFunnelDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}