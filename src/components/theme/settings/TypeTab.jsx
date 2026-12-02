import OptionChips from "@/components/theme/OptionChips";
import { STORE_FONTS } from "@/lib/storefront-theme";

const OPTIONS = STORE_FONTS.map((font) => ({ value: font.value, label: font.label.replace(" — نسخي", "") }));

export default function TypeTab({ tokens, setGroup }) {
  return (
    <div className="space-y-4">
      <OptionChips
        label="خط العناوين"
        options={OPTIONS}
        value={tokens.fonts.heading}
        onChange={(value) => setGroup("fonts", { heading: value })}
      />
      <OptionChips
        label="خط النص"
        options={OPTIONS}
        value={tokens.fonts.body}
        onChange={(value) => setGroup("fonts", { body: value })}
      />
      <p className="rounded-md bg-paper-2 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
        المعاينة على اليمين تستخدم الزوج نفسه الذي سيراه الزبون، مع اتجاه من اليمين إلى اليسار.
      </p>
    </div>
  );
}