import { forwardRef } from "react";
import { ScanBarcode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A code field that submits on Enter — used by the POS and the order form. */
const BarcodeInput = forwardRef(function BarcodeInput(
  {
    value,
    onChange,
    onSubmit,
    placeholder = "امسح الباركود أو اكتبه",
    autoFocus = false,
    disabled = false,
    className,
  },
  ref,
) {
  return (
    <form
      className={cn("relative", className)}
      onSubmit={(event) => {
        event.preventDefault();
        const code = String(value || "").trim();
        if (!code || disabled) return;
        onSubmit?.(code);
      }}
    >
      <ScanBarcode className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted-foreground" />
      <Input
        ref={ref}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        dir="auto"
        autoComplete="off"
        className="h-11 ps-9 text-[13px]"
      />
    </form>
  );
});

export default BarcodeInput;