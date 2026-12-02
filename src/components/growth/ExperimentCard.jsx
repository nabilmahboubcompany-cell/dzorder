import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pause, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteExperiment, setExperimentStatus } from "@/lib/growth-fns";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/constants";

const STATUS = {
  draft: { label: "مسودة", className: "chip-neutral" },
  running: { label: "جارية", className: "chip-success" },
  stopped: { label: "متوقفة", className: "chip-warning" },
};

function Variant({ label, slug, views, orders, rate, leading }) {
  return (
    <div className={`rounded-md border p-3 ${leading ? "border-primary/40 bg-accent/50" : "border-border bg-paper-2"}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11.5px] font-semibold text-foreground">نسخة {label}</p>
        {leading ? <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">الأفضل</span> : null}
      </div>
      <p className="mt-1 truncate text-[11px] text-muted-foreground" dir="ltr">/offer/{slug}</p>
      <div className="mt-2 flex items-end justify-between">
        <span className="num text-[18px] font-bold text-foreground">{rate}%</span>
        <span className="text-[11px] text-muted-foreground">
          {formatNumber(orders)} طلب / {formatNumber(views)} زيارة
        </span>
      </div>
    </div>
  );
}

export default function ExperimentCard({ experiment, onChanged }) {
  const setStatus = useServerFn(setExperimentStatus);
  const remove = useServerFn(deleteExperiment);
  const meta = STATUS[experiment.status] || STATUS.draft;

  const statusMutation = useMutation({
    mutationFn: (status) => setStatus({ data: { id: experiment.id, status } }),
    onSuccess: () => onChanged?.(),
    onError: (error) => toast.error(error?.message || "تعذر تحديث التجربة"),
  });

  const removeMutation = useMutation({
    mutationFn: () => remove({ data: { id: experiment.id } }),
    onSuccess: () => {
      toast.success("تم حذف التجربة");
      onChanged?.();
    },
    onError: (error) => toast.error(error?.message || "تعذر الحذف"),
  });

  const leadingA = experiment.rate_a > experiment.rate_b;
  const leadingB = experiment.rate_b > experiment.rate_a;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-display text-[14.5px] font-semibold text-foreground">{experiment.name}</p>
            <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${meta.className}`}>{meta.label}</span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">توزيع {experiment.split}% / {100 - experiment.split}%</p>
        </div>
        <div className="flex items-center gap-1">
          {experiment.status === "running" ? (
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[11.5px]" onClick={() => statusMutation.mutate("stopped")} disabled={statusMutation.isPending}>
              <Pause className="h-3.5 w-3.5" /> إيقاف
            </Button>
          ) : (
            <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[11.5px]" onClick={() => statusMutation.mutate("running")} disabled={statusMutation.isPending}>
              <Play className="h-3.5 w-3.5" /> بدء
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive" onClick={() => removeMutation.mutate()} disabled={removeMutation.isPending} aria-label="حذف التجربة">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Variant label="A" slug={experiment.slug_a} views={experiment.views_a} orders={experiment.orders_a} rate={experiment.rate_a} leading={leadingA} />
        <Variant label="B" slug={experiment.slug_b} views={experiment.views_b} orders={experiment.orders_b} rate={experiment.rate_b} leading={leadingB} />
      </div>

      {experiment.views_a + experiment.views_b < 100 && experiment.status === "running" ? (
        <p className="mt-2 text-[11px] text-muted-foreground">البيانات مبكرة: لا تُعلن نسخة فائزة قبل 100 زيارة لكل نسخة.</p>
      ) : null}
    </div>
  );
}