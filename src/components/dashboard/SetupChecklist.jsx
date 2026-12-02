import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

/**
 * قائمة تهيئة المتجر. تختفي كلياً عند اكتمال كل الخطوات.
 * steps: [{ label, done, to }]
 */
export default function SetupChecklist({ steps = [], className }) {
  if (!steps.length) return null;
  const done = steps.filter((step) => step.done).length;
  if (done >= steps.length) return null;

  return (
    <Panel className={className}>
      <PanelHeader
        title="قائمة التهيئة"
        description="أكمل الخطوات لتحصل على أرقام أدق"
        action={<span className="num text-[13px] font-semibold text-foreground">{done} من {steps.length}</span>}
      />
      <div className="h-1 w-full bg-paper-2">
        <div
          className="h-1 bg-primary transition-[width] duration-240"
          style={{ width: `${Math.round((done / steps.length) * 100)}%` }}
        />
      </div>
      <ol className="divide-y divide-border">
        {steps.map((step) => (
          <li key={step.label}>
            <Link
              to={step.to}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-paper-2 sm:px-5"
            >
              <span
                className={cn(
                  "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                  step.done ? "border-primary bg-primary text-primary-foreground" : "border-line-strong text-transparent",
                )}
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span className={cn("flex-1 text-[13px]", step.done ? "text-muted-foreground line-through" : "text-foreground")}>
                {step.label}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}