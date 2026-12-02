import OptionChips from "@/components/theme/OptionChips";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HERO_TYPE_OPTIONS } from "@/lib/theme-labels";

export default function HeroTab({ tokens, setGroup }) {
  const hero = tokens.hero;
  return (
    <div className="space-y-3">
      <OptionChips
        label="نوع خلفية الهيرو"
        options={HERO_TYPE_OPTIONS}
        value={hero.hero_type}
        onChange={(value) => setGroup("hero", { hero_type: value })}
      />
      {hero.hero_type !== "none" ? (
        <div>
          <Label className="text-[11.5px] text-muted-foreground">
            {hero.hero_type === "video" ? "رابط الفيديو (MP4 مباشر)" : "رابط الصورة"}
          </Label>
          <Input
            value={hero.hero_url}
            onChange={(event) => setGroup("hero", { hero_url: event.target.value })}
            placeholder={hero.hero_type === "video" ? "https://…/hero.mp4" : "https://…/hero.jpg"}
            className="mt-1.5 text-[12px]"
            dir="ltr"
          />
          <p className="mt-1 text-[10.5px] text-muted-foreground">
            تظهر الخلفية أعلى الصفحة الرئيسية فوق اسم المتجر. اتركها فارغة لاستخدام تدرّج ألوان السمة.
          </p>
        </div>
      ) : (
        <p className="rounded-md bg-paper-2 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
          بدون خلفية: يُستخدم تدرّج من اللون الأساسي إلى الثانوي.
        </p>
      )}
    </div>
  );
}