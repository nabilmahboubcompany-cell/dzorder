import { LayoutTemplate } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import AppearanceControls from "@/components/theme/AppearanceControls";
import OptionChips from "@/components/theme/OptionChips";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CARD_LAYOUTS,
  CARD_STYLES,
  CONTENT_WIDTHS,
  FOOTER_SHAPES,
  GRID_GAPS,
  HEADER_SHAPES,
  HERO_STYLES,
} from "@/lib/storefront-theme";

// شكل الترويسة والتذييل + تباعد المنتجات وعرض المحتوى، فوق ضبط القالب الدقيق.
export default function ChromePanel({ value, onChange }) {
  const appearance = value.appearance || {};
  return (
    <Panel>
      <PanelHeader
        title="الترويسة والتذييل والتباعد"
        description="شكل أعلى المتجر وأسفله، وتباعد المنتجات وعرض الصفحة"
        action={<LayoutTemplate className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
      />
      <div className="space-y-3.5 p-3 sm:p-4">
        <OptionChips
          label="شكل الترويسة"
          options={HEADER_SHAPES}
          value={appearance.header_shape || "auto"}
          onChange={(next) => onChange("header_shape", next)}
        />
        <OptionChips
          label="شكل التذييل"
          options={FOOTER_SHAPES}
          value={appearance.footer_shape || "auto"}
          onChange={(next) => onChange("footer_shape", next)}
        />
        <div className="grid gap-3.5 sm:grid-cols-2">
          <OptionChips
            label="تباعد المنتجات"
            options={GRID_GAPS}
            value={appearance.grid_gap || "normal"}
            onChange={(next) => onChange("grid_gap", next)}
          />
          <OptionChips
            label="عرض المحتوى"
            options={CONTENT_WIDTHS}
            value={appearance.content_width || "standard"}
            onChange={(next) => onChange("content_width", next)}
          />
        </div>
        <OptionChips
          label="شكل بطاقات المنتجات"
          options={CARD_LAYOUTS}
          value={value.layout}
          onChange={(next) => onChange("layout", next)}
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <Label className="text-[11.5px] text-muted-foreground">تخطيط الواجهة</Label>
            <Select
              value={appearance.hero_style || "auto"}
              onValueChange={(next) => onChange("hero_style", next)}
            >
              <SelectTrigger className="mt-1.5 h-9 text-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HERO_STYLES.map((style) => (
                  <SelectItem key={style.value} value={style.value} className="text-[12px]">
                    {style.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11.5px] text-muted-foreground">شكل بطاقة المنتج</Label>
            <Select
              value={appearance.card_style || "auto"}
              onValueChange={(next) => onChange("card_style", next)}
            >
              <SelectTrigger className="mt-1.5 h-9 text-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARD_STYLES.map((style) => (
                  <SelectItem key={style.value} value={style.value} className="text-[12px]">
                    {style.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="border-t border-border pt-3.5">
          <AppearanceControls value={value} onChange={(key, next) => onChange(key, next)} />
        </div>
      </div>
    </Panel>
  );
}