import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, Loader2, Plus } from "lucide-react";
import { listExperiments } from "@/lib/growth-fns";
import { PageHeader, Panel, PanelHeader, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import ExperimentDialog from "@/components/growth/ExperimentDialog";
import ExperimentCard from "@/components/growth/ExperimentCard";

export const Route = createFileRoute("/_authed/_app/experiments")({
  head: () => ({ meta: [{ title: "اختبارات A/B — DzOrder" }] }),
  component: ExperimentsPage,
});

function ExperimentsPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const fetchExperiments = useServerFn(listExperiments);
  const { data, isLoading } = useQuery({
    queryKey: ["experiments"],
    queryFn: () => fetchExperiments(),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["experiments"] });
  const experiments = data?.experiments || [];
  const landings = data?.landings || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="اختبارات A/B"
        description="قارن صفحتي هبوط لنفس المنتج، واعرف أيّهما يجلب طلبات أكثر بدل التخمين."
        action={
          <Button className="gap-2" onClick={() => setOpen(true)} disabled={landings.length < 2}>
            <Plus className="h-4 w-4" /> تجربة جديدة
          </Button>
        }
      />

      <Panel>
        <PanelHeader
          title="التجارب"
          description="تُوزَّع الزيارات مناصفة، وكل زائر يبقى على نسخته حتى تنتهي التجربة."
        />
        {isLoading ? (
          <div className="grid place-items-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : experiments.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title={landings.length < 2 ? "تحتاج صفحتي هبوط لنفس المنتج" : "لا توجد تجربة بعد"}
            description={
              landings.length < 2
                ? "أنشئ صفحتي هبوط لنفس المنتج من صفحة صفحات الهبوط، ثم عُد لبدء التجربة."
                : "أنشئ تجربة بين صفحتين منشورتين، وستُوزَّع الزيارات بينهما تلقائياً."
            }
          />
        ) : (
          <div className="grid gap-3 p-4 lg:grid-cols-2">
            {experiments.map((experiment) => (
              <ExperimentCard key={experiment.id} experiment={experiment} onChanged={refresh} />
            ))}
          </div>
        )}
      </Panel>

      <p className="text-[11.5px] leading-relaxed text-muted-foreground">
        نسبة التحويل = عدد الطلبات ÷ عدد الزيارات لكل نسخة. الزيارات تُحتسب عند فتح الصفحة، والطلبات من الطلبات الفعلية
        المسجّلة على تلك الصفحة.
      </p>

      <ExperimentDialog open={open} onOpenChange={setOpen} landings={landings} onCreated={refresh} />
    </div>
  );
}