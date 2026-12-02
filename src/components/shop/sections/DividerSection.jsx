import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function DividerSection({ section, theme }) {
  const values = section.values || {};
  const look = lookFor(theme);
  const kind = values.kind || "line";

  if (values.title) {
    return (
      <section className="py-5">
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-black/10" />
          <span className={cn("text-[11.5px] font-semibold tracking-wide", look.muted)}>{values.title}</span>
          <span className="h-px flex-1 bg-black/10" />
        </div>
      </section>
    );
  }

  if (kind === "space") return <div className="h-8" aria-hidden="true" />;

  if (kind === "dots") {
    return (
      <div className="flex items-center justify-center gap-1.5 py-6" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="h-1.5 w-1.5 rounded-full bg-black/20" />
        ))}
      </div>
    );
  }

  return <hr className="my-6 border-black/10" />;
}