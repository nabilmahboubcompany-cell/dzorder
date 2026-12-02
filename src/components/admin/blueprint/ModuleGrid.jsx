import { ARCH_MODULES } from "@/lib/blueprint/architecture";

export default function ModuleGrid() {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {ARCH_MODULES.map((module, index) => (
        <div key={module.key} className="flex flex-col rounded-lg border border-border bg-card p-3.5">
          <div className="flex items-start gap-2">
            <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border border-border bg-paper-2 text-[10px] font-semibold text-muted-foreground">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="font-display text-[13.5px] font-semibold text-foreground">{module.name}</p>
              <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">{module.purpose}</p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {module.entities.map((entity) => {
              const isNew = entity.includes("(جديد)");
              return (
                <span
                  key={entity}
                  className={
                    isNew
                      ? "rounded border border-dashed border-chart-3/60 px-1.5 py-0.5 text-[10px] text-foreground/70"
                      : "rounded bg-paper-2 px-1.5 py-0.5 text-[10px] text-foreground/70"
                  }
                >
                  {entity}
                </span>
              );
            })}
          </div>
          {module.dependsOn.length ? (
            <p className="mt-auto pt-2 text-[10px] text-muted-foreground">يعتمد على: {module.dependsOn.join(" · ")}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}