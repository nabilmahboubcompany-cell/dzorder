import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

const BAR_TONES = ["bg-rail/20", "bg-rail/30", "bg-rail/45", "bg-primary/65", "bg-primary"];

/** Visit → cart → order → confirmation → delivery, drawn from real period records. */
export default function ConversionFunnel({ steps = [], className }) {
  const values = steps.map((step) => Number(step.value) || 0);
  const max = Math.max(...values, 1);
  const reference = values[0] || max;
  const empty = values.every((value) => value === 0);

  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader title="قمع التحويل" description="من الزيارة إلى التسليم" />
      {empty ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          لا زيارات مسجلة في هذه الفترة بعد.
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-3 px-4 py-4 sm:px-5">
          {steps.map((step, index) => {
            const value = Number(step.value) || 0;
            const width = Math.max((value / max) * 100, 3);
            const share = reference ? Math.round((value / reference) * 100) : 0;
            return (
              <div key={step.key}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-[12px] text-muted-foreground">{step.label}</span>
                  <span className="num text-[12px] font-semibold text-foreground">
                    {formatNumber(value)}
                    <span className="ms-1.5 text-[10.5px] font-normal text-muted-foreground">{share}%</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-paper-3">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-500", BAR_TONES[index] || "bg-primary")}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}