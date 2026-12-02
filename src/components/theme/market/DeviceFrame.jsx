import { Monitor, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

// إطار معاينة: هاتف أو حاسوب، قابل للتبديل.
export default function DeviceFrame({ device = "desktop", onChange, children, className }) {
  const phone = device === "phone";
  return (
    <div className={cn("space-y-3", className)}>
      {onChange ? (
        <div className="flex items-center justify-center gap-1">
          {[
            { value: "phone", label: "هاتف", icon: Smartphone },
            { value: "desktop", label: "حاسوب", icon: Monitor },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => onChange(item.value)}
              aria-pressed={device === item.value}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                device === item.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex justify-center">
        <div
          className={cn(
            "w-full overflow-hidden bg-card transition-all",
            phone ? "max-w-[360px] rounded-[26px] border-[7px] border-rail p-1" : "rounded-lg border border-border",
          )}
        >
          <div className={cn("overflow-y-auto", phone ? "max-h-[600px] rounded-[18px]" : "max-h-[70vh]")}>{children}</div>
        </div>
      </div>
    </div>
  );
}