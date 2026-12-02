import OptionChips from "@/components/theme/OptionChips";
import { CHROME_OPTIONS } from "@/lib/theme-labels";
import { FOOTER_SHAPES, HEADER_SHAPES } from "@/lib/storefront-theme";

export default function ChromeTab({ tokens, setGroup }) {
  return (
    <div className="space-y-4">
      <OptionChips
        label="موضع الشعار"
        options={CHROME_OPTIONS.logo}
        value={tokens.chrome.logo}
        onChange={(value) => setGroup("chrome", { logo: value })}
      />
      <OptionChips
        label="القائمة"
        options={CHROME_OPTIONS.nav}
        value={tokens.chrome.nav}
        onChange={(value) => setGroup("chrome", { nav: value })}
      />
      <OptionChips
        label="محتوى التذييل"
        options={CHROME_OPTIONS.footer}
        value={tokens.chrome.footer}
        onChange={(value) => setGroup("chrome", { footer: value })}
      />
      <OptionChips
        label="شكل الرأس"
        options={HEADER_SHAPES}
        value={tokens.chrome.header_shape}
        onChange={(value) => setGroup("chrome", { header_shape: value })}
      />
      <OptionChips
        label="ترتيب التذييل"
        options={FOOTER_SHAPES}
        value={tokens.chrome.footer_shape}
        onChange={(value) => setGroup("chrome", { footer_shape: value })}
      />
    </div>
  );
}