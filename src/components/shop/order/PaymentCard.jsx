import { Banknote, Check } from "lucide-react";

// Cash on delivery is the only method in a store, so it renders as a settled
// choice rather than a select: a reassuring card, not a disabled control.
export default function PaymentCard({ label, hint }) {
  return (
    <div className="flex min-h-[64px] items-center gap-3 rounded-[var(--of-radius,10px)] border-[1.5px] border-[var(--of-accent)] bg-[var(--of-accent-soft)] px-4 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[var(--of-accent)]">
        <Banknote className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold text-[#1E1B18]">{label}</span>
        {hint ? <span className="mt-0.5 block text-[12px] leading-snug text-[#6B645C]">{hint}</span> : null}
      </span>
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--of-accent)] text-[var(--of-on-accent)]">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
    </div>
  );
}