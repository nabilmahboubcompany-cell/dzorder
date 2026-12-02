import { Plus } from "lucide-react";

export default function AddSectionBar({ definitions, used, onAdd }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong bg-paper-2/50 p-3">
      <p className="mb-2 text-[11.5px] font-semibold text-foreground">إضافة قسم</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {definitions.map((definition) => (
          <button
            key={definition.type}
            type="button"
            onClick={() => onAdd(definition.type)}
            className="flex items-start gap-2 rounded-md border border-border bg-card p-2 text-right transition-colors hover:border-primary/40 hover:bg-accent/40"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded bg-accent text-accent-foreground">
              <Plus className="h-3 w-3" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5">
                <span className="text-[12px] font-semibold text-foreground">{definition.label}</span>
                {used.includes(definition.type) ? (
                  <span className="rounded-full bg-paper-2 px-1.5 py-0.5 text-[9.5px] text-muted-foreground">مضاف</span>
                ) : null}
              </span>
              <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted-foreground">
                {definition.description}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}