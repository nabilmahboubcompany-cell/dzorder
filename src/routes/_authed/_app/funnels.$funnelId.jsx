import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { ExternalLink, Loader2, Plus, Rocket, Save } from "lucide-react";
import { toast } from "sonner";
import { getFunnelAnalytics, getFunnelStudio, saveFunnel, setFunnelStatus } from "@/lib/funnel-fns";
import { FUNNEL_STEP_TYPES, makeStepId, stepTypeLabel } from "@/lib/conversion";
import { PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FunnelStepRow from "@/components/funnel/FunnelStepRow";
import FunnelPreview from "@/components/funnel/FunnelPreview";
import FunnelAnalytics from "@/components/funnel/FunnelAnalytics";

export const Route = createFileRoute("/_authed/_app/funnels/$funnelId")({
  component: FunnelEditorPage,
});

const newStep = (type, index) => ({
  id: makeStepId(),
  type,
  label: stepTypeLabel(type),
  product_id: "",
  theme_page_id: "",
  headline: "",
  subtitle: "",
  cta_text: type === "landing" ? "اطلب الآن" : "",
  next: "",
  on_accept: "",
  on_reject: "",
  blocks: [],
});

function FunnelEditorPage() {
  const { funnelId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchStudio = useServerFn(getFunnelStudio);
  const fetchAnalytics = useServerFn(getFunnelAnalytics);
  const save = useServerFn(saveFunnel);
  const changeStatus = useServerFn(setFunnelStatus);

  const { data, isLoading } = useQuery({
    queryKey: ["funnel-studio", funnelId],
    queryFn: () => fetchStudio({ data: { funnelId } }),
  });
  const { data: analytics } = useQuery({
    queryKey: ["funnel-analytics", funnelId],
    queryFn: () => fetchAnalytics({ data: { funnelId } }),
  });

  const [name, setName] = useState("");
  const [steps, setSteps] = useState([]);
  const [selected, setSelected] = useState("");
  const [dirty, setDirty] = useState(false);
  const funnel = data?.funnel;

  useEffect(() => {
    if (!funnel) return;
    setName(funnel.name);
    setSteps(funnel.steps || []);
    setSelected((funnel.steps || [])[0]?.id || "");
    setDirty(false);
  }, [funnel?.id]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["funnel-studio", funnelId] });
    queryClient.invalidateQueries({ queryKey: ["funnel-analytics", funnelId] });
    queryClient.invalidateQueries({ queryKey: ["funnels"] });
  };

  const saveMutation = useMutation({
    mutationFn: () => save({ data: { id: funnelId, name: name.trim(), steps } }),
    onSuccess: () => {
      toast.success("تم حفظ المسار");
      setDirty(false);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحفظ"),
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      await save({ data: { id: funnelId, name: name.trim(), steps } });
      const next = funnel?.status === "published" ? "draft" : "published";
      return changeStatus({ data: { id: funnelId, status: next } });
    },
    onSuccess: (result) => {
      toast.success(result?.slug ? `المسار متاح على /f/${result.slug}` : "تم تحديث حالة النشر");
      setDirty(false);
      refresh();
    },
    onError: (error) => toast.error(error?.message || "تعذر النشر"),
  });

  const updateStep = (id, patch) => {
    setSteps((prev) => prev.map((step) => (step.id === id ? { ...step, ...patch } : step)));
    setDirty(true);
  };

  const addStep = (type) => {
    const step = newStep(type, steps.length);
    setSteps((prev) => [...prev, step]);
    setSelected(step.id);
    setDirty(true);
  };

  const removeStep = (id) => {
    setSteps((prev) => prev.filter((step) => step.id !== id));
    setSelected((prev) => (prev === id ? "" : prev));
    setDirty(true);
  };

  const onDragEnd = (result) => {
    if (!result.destination || result.destination.index === result.source.index) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(result.source.index, 1);
      next.splice(result.destination.index, 0, moved);
      return next;
    });
    setDirty(true);
  };

  if (isLoading || !data) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!funnel) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">هذا المسار غير موجود.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/funnels">العودة للمسارات</Link>
        </Button>
      </div>
    );
  }

  const selectedStep = steps.find((step) => step.id === selected) || null;
  const published = funnel.status === "published";

  return (
    <div>
      <PageHeader
        title="تحرير المسار"
        description="رتّب الخطوات بالسحب، اربط الانتقالات، وعاين كل خطوة قبل النشر."
        action={
          <>
            <Button variant="outline" className="gap-1.5" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ
            </Button>
            <Button className="gap-1.5" onClick={() => publishMutation.mutate()} disabled={publishMutation.isPending}>
              {publishMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
              {published ? "إلغاء النشر" : "نشر المسار"}
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setDirty(true);
          }}
          maxLength={80}
          className="h-9 w-full max-w-xs"
        />
        <span
          className={
            published
              ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
              : "rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700"
          }
        >
          {published ? "منشور" : "مسودة"}
        </span>
        {published ? (
          <a
            href={`/f/${funnel.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" /> /f/{funnel.slug}
          </a>
        ) : null}
        {dirty ? <span className="text-[11px] text-muted-foreground">تغييرات غير محفوظة</span> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader title="خطوات المسار" description={`${steps.length} خطوات بالترتيب`} />
            <div className="p-3">
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="funnel-steps">
                  {(provided) => (
                    <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                      {steps.map((step, index) => (
                        <FunnelStepRow
                          key={step.id}
                          step={step}
                          index={index}
                          steps={steps}
                          products={data.products || []}
                          themePages={data.themePages || []}
                          selected={selected === step.id}
                          onSelect={setSelected}
                          onUpdate={updateStep}
                          onRemove={removeStep}
                        />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>

              {steps.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-muted-foreground">أضف أول خطوة للمسار.</p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
                {FUNNEL_STEP_TYPES.map((type) => (
                  <Button
                    key={type.value}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1 rounded-md text-[11.5px]"
                    onClick={() => addStep(type.value)}
                  >
                    <Plus className="h-3 w-3" /> {type.label}
                  </Button>
                ))}
              </div>
            </div>
          </Panel>

          <FunnelAnalytics analytics={analytics} />
        </div>

        <FunnelPreview step={selectedStep} data={data} />
      </div>
    </div>
  );
}