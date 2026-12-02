import { useEffect, useRef, useState } from "react";
import { Banknote, Loader2, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// The submit control, plus a docked copy on phones that appears only while the
// inline button is off screen, so there is never a duplicate on view.
export default function OrderSubmit({ label, total, pending, note, height, fontSize, labels }) {
  const anchor = useRef(null);
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const node = anchor.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setDocked(!entry.isIntersecting), {
      rootMargin: "-80px 0px 0px 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const button = (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center justify-center gap-2.5 rounded-[var(--of-btn-radius,12px)] px-5 font-extrabold text-[var(--of-on-accent)] transition duration-150 hover:-translate-y-px active:translate-y-0 active:scale-[0.99] disabled:cursor-wait disabled:translate-y-0"
      style={{
        backgroundColor: "var(--of-accent)",
        height,
        fontSize,
        boxShadow: "0 10px 24px -10px var(--of-shadow)",
      }}
    >
      {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
      <span className="truncate">{label}</span>
      <span className="num shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold" style={{ backgroundColor: "rgba(255,255,255,0.18)" }}>
        {total}
      </span>
    </button>
  );

  return (
    <div className="mt-6">
      <div ref={anchor}>{button}</div>

      {note ? (
        <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[12.5px] leading-relaxed text-[#6B645C]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{note}</span>
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11.5px] text-[#6B645C]">
        <span className="inline-flex items-center gap-1.5">
          <Banknote className="h-3.5 w-3.5" />
          {labels.cod}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          {labels.noAccount}
        </span>
      </div>

      {docked ? (
        <div
          className={cn(
            "fixed inset-x-0 bottom-0 z-40 border-t border-[#E7E1D9] bg-white/95 px-4 pt-3 backdrop-blur md:hidden",
          )}
          style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
        >
          {button}
        </div>
      ) : null}
    </div>
  );
}