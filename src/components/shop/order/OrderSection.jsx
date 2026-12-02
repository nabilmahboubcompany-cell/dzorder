import { cn } from "@/lib/utils";

// A numbered chapter of the order sheet: hairline, circled step, then content.
export default function OrderSection({ step, title, action, children, className }) {
  return (
    <section className={cn("border-t border-[#E7E1D9] pt-6", className)}>
      <div className="mb-4 flex items-center gap-2.5">
        <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--of-accent-soft)] text-[12.5px] font-bold text-[var(--of-accent)]">
          {step}
        </span>
        <h3 className="text-[15px] font-bold leading-tight text-[#1E1B18]">{title}</h3>
        {action ? <div className="ms-auto">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}