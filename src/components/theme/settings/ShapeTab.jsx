import OptionChips from "@/components/theme/OptionChips";
import { BUTTON_SHAPES, CORNER_STYLES } from "@/lib/storefront-theme";

export default function ShapeTab({ tokens, setGroup }) {
  return (
    <div className="space-y-4">
      <OptionChips
        label="شكل الأزرار"
        options={BUTTON_SHAPES}
        value={tokens.buttons.button_shape}
        onChange={(value) => setGroup("buttons", { button_shape: value })}
      />
      <OptionChips
        label="زوايا البطاقات والحقول"
        options={CORNER_STYLES}
        value={tokens.buttons.corner_style}
        onChange={(value) => setGroup("buttons", { corner_style: value })}
      />
    </div>
  );
}