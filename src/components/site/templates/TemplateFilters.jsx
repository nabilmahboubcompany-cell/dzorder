import { TEMPLATE_NICHES } from "@/lib/template-media";
import { cn } from "@/lib/utils";

export default function TemplateFilters({ value, onChange, counts }) {
  return (
    <div className="scrollbar-thin -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {TEMPLATE_NICHES.map((niche) => {
        const active = value === niche;
        const count = niche === "الكل" ? counts.total : counts[niche] || 0;
        if (niche !== "الكل" && count === 0) return null;
        return (
          <button
            key={niche}
            type="button"
            onClick={() => onChange(niche)}
            aria-pressed={active}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-line-strong hover:text-foreground",
            )}
          >
            {niche}
            <span className={cn("num text-[10.5px]", active ? "text-primary-foreground/70" : "text-muted-foreground/60")}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}