import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// One labelled field of the order form: label row, leading icon, trailing valid
// mark and an inline message. The control itself is passed as children so the
// same shell serves inputs, textareas and selects.
export default function OrderField({
  label,
  required = false,
  optional = false,
  optionalLabel = "اختياري",
  hint,
  error,
  valid = false,
  icon,
  full = false,
  children,
}) {
  return (
    <div className={cn("space-y-1.5", full ? "sm:col-span-2" : "")}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13.5px] font-semibold leading-tight text-[#1E1B18]">
          {label}
          {required ? (
            <span className="ms-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--of-accent)] align-middle" />
          ) : null}
        </span>
        {optional && !required ? <span className="text-[11.5px] text-[#6B645C]">{optionalLabel}</span> : null}
      </div>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-[#6B645C]">
            {icon}
          </span>
        ) : null}
        {children}
        {valid && !error ? (
          <Check className="pointer-events-none absolute inset-y-0 end-3.5 my-auto h-4 w-4 text-[#1E7B4F]" />
        ) : null}
      </div>
      {error ? (
        <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#B3261E]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[#6B645C]">{hint}</p>
      ) : null}
    </div>
  );
}