import { Type } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { HEADING_FONTS, STORE_FONTS } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

function FontButton({ font, active, sample, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "rounded-md border px-3 py-2.5 text-right transition-colors",
        active ? "border-primary bg-accent/60" : "border-border bg-card hover:border-primary/40",
      )}
      style={{ fontFamily: font.stack }}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-foreground">{font.label}</span>
        {active ? <span className="text-[10px] font-bold text-primary">مختار</span> : null}
      </span>
      <span className="mt-1 block text-[11px] text-muted-foreground">{sample}</span>
    </button>
  );
}

// خط النصوص وخط العناوين: مستقلان حتى يجمع التاجر بين خط للقراءة وآخر للعناوين.
export default function FontPanel({ font, headingFont, onChange }) {
  return (
    <Panel>
      <PanelHeader
        title="الخطوط"
        description="خط النصوص وخط العناوين يُطبَّقان على كل صفحات متجرك"
        action={<Type className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
      />
      <div className="p-3 sm:p-4">
        <p className="text-[11.5px] font-semibold text-foreground">خط النصوص</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {STORE_FONTS.map((item) => (
            <FontButton
              key={item.value}
              font={item}
              active={font === item.value}
              sample="طلبك يوصل لكل الولايات"
              onSelect={() => onChange("font", item.value)}
            />
          ))}
        </div>

        <p className="mt-4 border-t border-border pt-3.5 text-[11.5px] font-semibold text-foreground">
          خط العناوين
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {HEADING_FONTS.map((item) => (
            <FontButton
              key={item.value}
              font={item.value === "auto" ? { label: item.label, stack: "inherit" } : item}
              active={(headingFont || "auto") === item.value}
              sample="عناوين المتجر"
              onSelect={() => onChange("heading", item.value)}
            />
          ))}
        </div>
      </div>
    </Panel>
  );
}