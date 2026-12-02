import { Home, Package, Palette, Rocket } from "lucide-react";
import { SURFACE_LABELS } from "@/lib/theme-sections";
import { cn } from "@/lib/utils";

const ICONS = { brand: Palette, home: Home, product: Package, landing: Rocket };
const ORDER = ["brand", "home", "product", "landing"];

export default function SurfaceTabs({ surface, onChange }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-paper-2 p-1">
      {ORDER.map((key) => {
        const Icon = ICONS[key];
        const active = surface === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {SURFACE_LABELS[key]}
          </button>
        );
      })}
    </div>
  );
}