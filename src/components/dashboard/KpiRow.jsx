import { cn } from "@/lib/utils";

/** One card, four hairline-divided cells — the standard metric row of every page. */
export default function KpiRow({ items = [], className }) {
  return (
    <div
      className={cn(
        "dz-panel-3d grid grid-cols-2 divide-x divide-x-reverse divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-y-0",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="px-4 py-4 sm:px-5">
          <p className="text-[12px] font-medium text-muted-foreground">{item.label}</p>
          <p className="num mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-foreground sm:text-[28px]">
            {item.value}
          </p>
          {item.hint ? <p className="mt-2 text-[11px] text-muted-foreground">{item.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}