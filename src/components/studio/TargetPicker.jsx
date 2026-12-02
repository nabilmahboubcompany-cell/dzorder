import { cn } from "@/lib/utils";

export default function TargetPicker({ targets = [], targetId, onChange }) {
  return (
    <div className="flex max-h-[104px] flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border bg-card p-2">
      {targets.map((target) => {
        const active = target.id === targetId;
        return (
          <button
            key={target.id}
            type="button"
            onClick={() => onChange(target.id)}
            className={cn(
              "flex max-w-[190px] items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] font-medium transition-colors",
              active
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {target.image ? (
              <img src={target.image} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
            ) : (
              <span className="h-6 w-6 shrink-0 rounded bg-paper-2" />
            )}
            <span className="truncate">{target.name}</span>
          </button>
        );
      })}
    </div>
  );
}