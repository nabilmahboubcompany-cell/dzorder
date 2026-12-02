import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-brand-600",
  secondary: "bg-secondary text-secondary-foreground hover:bg-neutral-200",
  outline: "border border-input bg-card text-foreground hover:bg-paper-2",
  ghost: "text-foreground hover:bg-paper-2",
  danger: "bg-danger-600 text-white hover:bg-danger-700",
};

const SIZES = {
  sm: "h-8 gap-1.5 px-3 text-[12px]",
  md: "h-10 gap-2 px-4 text-[13.5px]",
  lg: "h-12 gap-2 px-6 text-[15px]",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon: Icon,
  className,
  children,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center rounded-[10px] font-semibold transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}