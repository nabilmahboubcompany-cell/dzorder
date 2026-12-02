import { Zap } from "lucide-react";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

export default function UrgencySection({ section, theme }) {
  const v = section.values || {};
  if (!v.text) return null;
  const look = lookFor(theme);

  return (
    <section className="pt-6">
      <div
        className={cn("flex items-start gap-2.5 rounded-md px-3.5 py-3", look.card)}
        style={{ backgroundColor: "color-mix(in srgb, var(--shop-primary) 10%, white)" }}
      >
        <Zap className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--shop-primary)" }} strokeWidth={2} />
        <div>
          <p className={cn("text-[12.5px] font-semibold", look.ink)}>{v.text}</p>
          {v.subtext ? <p className={cn("mt-0.5 text-[11px]", look.muted)}>{v.subtext}</p> : null}
        </div>
      </div>
    </section>
  );
}