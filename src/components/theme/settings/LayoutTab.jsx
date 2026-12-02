import OptionChips from "@/components/theme/OptionChips";
import { STORE_TEMPLATES } from "@/lib/store-templates";
import { CARD_LAYOUTS, CONTENT_WIDTHS, HEADING_SCALES, SECTION_SPACINGS } from "@/lib/storefront-theme";

const TEMPLATES = STORE_TEMPLATES.map((template) => ({ value: template.value, label: template.label }));

export default function LayoutTab({ tokens, setGroup }) {
  return (
    <div className="space-y-4">
      <OptionChips
        label="عرض الحاوية"
        options={CONTENT_WIDTHS}
        value={tokens.layout.content_width}
        onChange={(value) => setGroup("layout", { content_width: value })}
      />
      <OptionChips
        label="تباعد الأقسام"
        options={SECTION_SPACINGS}
        value={tokens.layout.section_spacing}
        onChange={(value) => setGroup("layout", { section_spacing: value })}
      />
      <OptionChips
        label="عرض المنتجات"
        options={CARD_LAYOUTS}
        value={tokens.layout.card_layout}
        onChange={(value) => setGroup("layout", { card_layout: value })}
      />
      <OptionChips
        label="حجم العناوين"
        options={HEADING_SCALES}
        value={tokens.layout.heading_scale}
        onChange={(value) => setGroup("layout", { heading_scale: value })}
      />
      <OptionChips
        label="قالب الهيكل"
        options={TEMPLATES}
        value={tokens.layout.template}
        onChange={(value) => setGroup("layout", { template: value })}
      />
    </div>
  );
}