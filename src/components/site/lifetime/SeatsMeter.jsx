import { Clock, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/** عدّاد المقاعد المتبقية — نفس الشكل في الصفحة الرئيسية وصفحة العرض. */
export default function SeatsMeter({ total, left, percent, tone = "dark", className }) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "rounded-xl border p-4 backdrop-blur",
        dark ? "border-white/15 bg-white/[0.06]" : "border-border bg-card",
        className,
      )}
    >
      <div className="flex items-center justify-between text-[12px] font-semibold">
        <span className={cn("flex items-center gap-1.5", dark ? "text-white" : "text-foreground")}>
          <Users className="h-3.5 w-3.5" strokeWidth={2} /> {left} مقعد متبقٍ
        </span>
        <span className={dark ? "text-white/55" : "text-muted-foreground"}>من {total}</span>
      </div>
      <div className={cn("mt-2.5 h-2 overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-paper-3")}>
        <div
          className="h-full rounded-full bg-success transition-all duration-700"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <p className={cn("mt-2 flex items-center gap-1.5 text-[11px]", dark ? "text-white/50" : "text-muted-foreground")}>
        <Clock className="h-3 w-3" strokeWidth={2} /> عند اكتمال العدد يُغلق العرض نهائياً ولا يعود.
      </p>
    </div>
  );
}