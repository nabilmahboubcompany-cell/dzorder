import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// One consistent section header for the whole storefront: eyebrow, title,
// short description and an optional trailing action.
export default function SectionHeading({ eyebrow, title, description, action, theme, className }) {
  const look = lookFor(theme);
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className={cn(look.eyebrow, "flex items-center gap-2")}>
            <span className="h-px w-5 bg-current opacity-40" />
            {eyebrow}
          </p>
        ) : null}
        <h2 className={cn("mt-2 text-balance", look.heading, look.ink)}>{title}</h2>
        {description ? (
          <p className={cn("mt-2 max-w-xl text-[12.5px] leading-[1.85]", look.muted)}>{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}