import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Segmented from "@/components/orders/builder/Segmented";
import { BUTTON_SIZES, FORM_RADII, FORM_SPACING } from "@/lib/order-form";
import { cn } from "@/lib/utils";

const PRESETS = ["#1FA463", "#111318", "#2563EB", "#7C3AED", "#EA580C", "#B3261E"];

export default function StyleControls({ form, patch, storeColor }) {
  const color = form.button_color || storeColor;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-[12px] font-medium text-foreground">لون الزر</Label>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => patch({ button_color: preset })}
              className={cn(
                "h-8 w-8 rounded-full border-2 transition",
                color.toLowerCase() === preset.toLowerCase()
                  ? "border-foreground"
                  : "border-transparent hover:scale-105",
              )}
              style={{ backgroundColor: preset }}
              aria-label={preset}
            />
          ))}
          <label className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-line-strong">
            <span className="absolute inset-0" style={{ backgroundColor: color }} />
            <input
              type="color"
              value={color}
              onChange={(event) => patch({ button_color: event.target.value.toUpperCase() })}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="لون مخصص"
            />
          </label>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={form.button_color || ""}
            onChange={(event) => patch({ button_color: event.target.value.trim() })}
            placeholder={storeColor}
            dir="ltr"
            maxLength={7}
            className="h-8 font-mono text-[11.5px]"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 text-[11px]"
            onClick={() => patch({ button_color: "" })}
          >
            لون المتجر
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-[12px] font-medium text-foreground">الزوايا</Label>
        <Segmented value={form.radius} options={FORM_RADII} onChange={(value) => patch({ radius: value })} />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[12px] font-medium text-foreground">حجم الزر</Label>
        <Segmented value={form.button_size} options={BUTTON_SIZES} onChange={(value) => patch({ button_size: value })} />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[12px] font-medium text-foreground">تباعد الخانات</Label>
        <Segmented value={form.spacing} options={FORM_SPACING} onChange={(value) => patch({ spacing: value })} />
      </div>

      <div className="grid gap-2.5">
        <div className="space-y-1.5">
          <Label className="text-[12px] font-medium text-foreground">علامة الإلزام</Label>
          <Input
            value={form.required_mark}
            onChange={(event) => patch({ required_mark: event.target.value })}
            maxLength={3}
            className="h-8 w-20 text-center text-[12px]"
          />
        </div>
        <label className="flex items-center justify-between gap-2 rounded-lg border border-border bg-paper-2 px-3 py-2">
          <span className="text-[11.5px] text-foreground">خانة الكمية في صفحة الهبوط</span>
          <Switch checked={form.allow_quantity} onCheckedChange={(value) => patch({ allow_quantity: value })} />
        </label>
      </div>
    </div>
  );
}