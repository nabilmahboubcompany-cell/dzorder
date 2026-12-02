import { presetPreviewStyle, radiusPreview } from "@/lib/store-design";
import { cn } from "@/lib/utils";

// معاينة مصغّرة لسمة: نفس بنية المتجر بلا بيانات — قبل التطبيق فقط.
export default function ThemeMiniPreview({ tokens, name = "", className }) {
  const style = presetPreviewStyle(tokens);
  const radius = radiusPreview(tokens?.corner_style);
  const button = tokens?.button_shape === "pill" ? "999px" : radius;

  return (
    <div className={cn("overflow-hidden rounded-md border border-black/10", className)} style={style} dir="rtl">
      <div className="flex items-center justify-between px-2 py-1.5" style={{ backgroundColor: style["--p-secondary"] }}>
        <span className="text-[8px] font-bold" style={{ color: "#fff" }}>
          {name || "متجرك"}
        </span>
        <span className="h-1.5 w-6 rounded-full bg-white/40" />
      </div>
      <div className="space-y-1.5 p-2">
        <div className="h-1.5 w-3/4 rounded" style={{ backgroundColor: style["--p-ink"], opacity: 0.8 }} />
        <div className="h-1 w-1/2 rounded" style={{ backgroundColor: style["--p-ink"], opacity: 0.35 }} />
        <div className="grid grid-cols-3 gap-1 pt-0.5">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="aspect-square border"
              style={{
                borderRadius: radius,
                backgroundColor: style["--p-bg"],
                borderColor: "rgba(0,0,0,0.12)",
              }}
            >
              <div className="m-1 h-1 rounded" style={{ backgroundColor: style["--p-ink"], opacity: 0.12 }} />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1 pt-0.5">
          <span
            className="px-2 py-0.5 text-[7px] font-bold text-white"
            style={{ backgroundColor: style["--p-primary"], borderRadius: button }}
          >
            اطلب الآن
          </span>
          <span className="h-1 w-6 rounded" style={{ backgroundColor: style["--p-ink"], opacity: 0.25 }} />
        </div>
      </div>
    </div>
  );
}