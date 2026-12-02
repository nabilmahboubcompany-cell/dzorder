import { Minus, Plus } from "lucide-react";

// Compact 40px stepper used in the order summary.
export default function QuantityStepper({ value, onChange, min = 1, max = 50, label = "الكمية" }) {
  const step = (delta) => onChange(Math.min(max, Math.max(min, value + delta)));

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={value <= min}
        aria-label={`تقليل ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-[#E7E1D9] bg-white text-[#1E1B18] transition hover:border-[var(--of-accent)] hover:text-[var(--of-accent)] disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="num w-8 text-center text-[15px] font-bold text-[#1E1B18]">{value}</span>
      <button
        type="button"
        onClick={() => step(1)}
        disabled={value >= max}
        aria-label={`زيادة ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-[#E7E1D9] bg-white text-[#1E1B18] transition hover:border-[var(--of-accent)] hover:text-[var(--of-accent)] disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}