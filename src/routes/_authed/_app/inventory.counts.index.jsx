import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, ClipboardList, Loader2, Plus } from "lucide-react";
import { createStockCount, listStockCounts } from "@/lib/stock-count-fns";
import { useWorkspace } from "@/hooks/useWorkspace";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard/ui";
import StockCountList from "@/components/inventory/StockCountList";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/_app/inventory/counts/")({
  component: StockCountsPage,
});

function StockCountsPage() {
  const { data: workspace } = useWorkspace();
  const store = workspace?.store;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["stock-counts", store?.id],
    enabled: !!store?.id,
    queryFn: () => listStockCounts(),
  });

  const createMutation = useMutation({
    mutationFn: () => createStockCount({ data: {} }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries();
      toast.success(`بدأت جلسة ${result.reference} — ${result.lines} صنف`);
      navigate({ to: "/inventory/counts/$countId", params: { countId: result.id } });
    },
    onError: (error) => toast.error(error?.message || "تعذر بدء الجرد"),
    onSettled: () => setCreating(false),
  });

  const openSession = (data?.sessions ?? []).find((session) => session.status === "draft");

  return (
    <div>
      <PageHeader
        title="الجرد"
        description="عدّ فعلي لكل صنف وخيار، مع إظهار الفرق وتسوية جماعية بنقرة واحدة."
        action={
          <>
            <Button variant="outline" asChild className="h-10 gap-2 text-[12.5px]">
              <Link to="/inventory">
                <ArrowRight className="h-4 w-4" /> المخزون
              </Link>
            </Button>
            <Button
              className="h-10 gap-2 bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
              disabled={creating || createMutation.isPending}
              onClick={() => {
                setCreating(true);
                createMutation.mutate();
              }}
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              بدء جرد جديد
            </Button>
          </>
        }
      />

      {openSession ? (
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 text-[12.5px] text-amber-800">
          لديك جلسة مفتوحة <b>{openSession.reference}</b> — أكمل عدّها أو طبّق التسوية قبل بدء جلسة جديدة.{" "}
          <Link
            to="/inventory/counts/$countId"
            params={{ countId: openSession.id }}
            className="font-semibold underline"
          >
            متابعة
          </Link>
        </div>
      ) : null}

      <Panel className="overflow-hidden">
        {isLoading ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : !data ? (
          <EmptyState icon={ClipboardList} title="أنشئ متجرك أولاً" description="الجرد مرتبط بأصناف متجرك." />
        ) : (
          <StockCountList sessions={data.sessions} />
        )}
      </Panel>
    </div>
  );
}