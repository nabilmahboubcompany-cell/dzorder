import { BadgeCheck, Headset, RotateCcw, Truck } from "lucide-react";
import { lookFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const ICONS = [Truck, BadgeCheck, RotateCcw, Headset];

export default function TrustSection({ section, theme }) {
  const v = section.values || {};
  const items = (v.items || []).filter((item) => item.title);
  if (!items.length) return null;
  const look = lookFor(theme);

  return (
    <section className="pt-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item, index) => {
          const Icon = ICONS[index % ICONS.length];
          return (
            <div key={index} className="flex items-start gap-2">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--shop-primary)" }} strokeWidth={1.8} />
              <div className="min-w-0">
                <p className={cn("text-[11.5px] font-semibold", look.ink)}>{item.title}</p>
                {item.text ? <p className={cn("text-[10.5px]", look.muted)}>{item.text}</p> : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}