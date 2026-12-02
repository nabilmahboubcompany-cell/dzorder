import { LOGO_MARK_URL } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The bag mark of the brand artwork, cropped to a square tile. */
export function LogoMark({ className }) {
  return (
    <span
      className={cn(
        "relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-black ring-1 ring-primary/25",
        className,
      )}
    >
      <img src={LOGO_MARK_URL} alt="" aria-hidden="true" className="h-full w-full object-contain" />
    </span>
  );
}

export default function Logo({ className, markClass, tone = "dark", subtitle = true }) {
  const light = tone === "light";
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={markClass} />
      <span className="leading-none">
        <span
          className={cn(
            "block font-display text-[1.3rem] font-bold leading-none tracking-tight",
            light ? "text-white" : "text-navy-950",
          )}
        >
          Dz<span className={light ? "text-brand-400" : "text-brand-600"}>Order</span>
        </span>
        {subtitle ? (
          <span
            className={cn(
              "mt-1 block text-[8.5px] font-semibold tracking-[0.26em]",
              light ? "text-white/40" : "text-navy-400",
            )}
          >
            BUILD • SELL • GROW
          </span>
        ) : null}
      </span>
    </span>
  );
}