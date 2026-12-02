import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

// Mobile-only buy bar. Keeps the price and the primary action reachable while
// the customer reads the product or the landing page.
export default function StickyBuyBar({ price, label, note, onClick, theme }) {
  const look = lookFor(theme);
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 px-4 pt-2.5 backdrop-blur lg:hidden"
      style={{ paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={cn("num text-[15px] font-extrabold leading-none", look.ink)}>{price}</p>
          {note ? <p className="mt-1 truncate text-[10.5px] text-black/45">{note}</p> : null}
        </div>
        <button
          type="button"
          onClick={onClick}
          className={cn("shrink-0 px-6 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90", look.btn)}
          style={{ backgroundColor: "var(--shop-primary)" }}
        >
          {label}
        </button>
      </div>
    </div>
  );
}