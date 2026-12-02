import { fontMeta } from "@/lib/storefront-theme";
import { readableOn } from "@/lib/theme-tokens";
import { cn } from "@/lib/utils";

const RADIUS = { sharp: "0px", crisp: "4px", soft: "10px", round: "18px", auto: "10px" };
const BUTTON_RADIUS = { sharp: "0px", soft: "10px", pill: "999px", auto: "8px" };
const WIDTH = { narrow: "22rem", standard: "100%", wide: "100%" };

// معاينة مصغّرة حقيقية للسمة: تُرسم بالتوكنات نفسها التي يقرأها المتجر.
export default function ThemeMiniStore({ tokens, name = "متجرك", className }) {
  const palette = tokens?.palette || {};
  const radius = RADIUS[tokens?.buttons?.corner_style] || RADIUS.soft;
  const buttonRadius = BUTTON_RADIUS[tokens?.buttons?.button_shape] || BUTTON_RADIUS.soft;
  const centered = tokens?.chrome?.logo === "center";
  const drawer = tokens?.chrome?.nav === "drawer";
  const body = fontMeta(tokens?.fonts?.body).stack;
  const heading = fontMeta(tokens?.fonts?.heading).stack;
  const heroImage = tokens?.hero?.hero_type === "image" ? tokens.hero.hero_url : "";
  const footerText = readableOn(palette.secondary);

  return (
    <div
      dir="rtl"
      className={cn("overflow-hidden rounded-lg border border-border", className)}
      style={{ backgroundColor: palette.background, color: palette.text, fontFamily: body, maxWidth: WIDTH[tokens?.layout?.content_width] || "100%" }}
    >
      <div
        className={cn("flex items-center gap-2 px-3 py-2", centered && "flex-col gap-1.5")}
        style={{ backgroundColor: palette.surface, borderBottom: `1px solid ${palette.border}` }}
      >
        <div className={cn("flex min-w-0 items-center gap-1.5", centered && "flex-col")}>
          <span
            className="grid h-5 w-5 shrink-0 place-items-center text-[9px] font-bold text-white"
            style={{ backgroundColor: palette.primary, borderRadius: radius }}
          >
            {name.slice(0, 1)}
          </span>
          <span className="truncate text-[10px] font-bold" style={{ fontFamily: heading }}>
            {name}
          </span>
        </div>
        <div className="ms-auto flex items-center gap-1">
          {drawer ? (
            <span className="grid h-4 w-4 place-items-center rounded" style={{ backgroundColor: palette.border }}>
              <span className="h-[1.5px] w-2" style={{ backgroundColor: palette.text }} />
            </span>
          ) : (
            <span className="flex gap-1">
              {[0, 1, 2].map((index) => (
                <span key={index} className="h-[3px] w-4 rounded-full" style={{ backgroundColor: palette.border }} />
              ))}
            </span>
          )}
          <span
            className="px-1.5 py-0.5 text-[7.5px] font-bold text-white"
            style={{ backgroundColor: palette.primary, borderRadius: buttonRadius }}
          >
            السلة
          </span>
        </div>
      </div>

      <div
        className="flex flex-col gap-1 px-3 py-4"
        style={
          heroImage
            ? { backgroundImage: `linear-gradient(0deg, rgba(0,0,0,0.55), rgba(0,0,0,0.25)), url(${heroImage})`, backgroundSize: "cover", backgroundPosition: "center", color: "#fff" }
            : { background: `linear-gradient(120deg, ${palette.primary}, ${palette.secondary})`, color: "#fff" }
        }
      >
        <span className="text-[6.5px] font-bold uppercase tracking-[0.28em] opacity-80">DZORDER</span>
        <span className="text-[13px] font-extrabold leading-tight" style={{ fontFamily: heading }}>
          منتجات مختارة بعناية
        </span>
        <span className="text-[8px] opacity-85">توصيل لكل الولايات · الدفع عند الاستلام</span>
        <span
          className="mt-1 w-fit px-2 py-0.5 text-[8px] font-bold"
          style={{ backgroundColor: "#fff", color: palette.primary, borderRadius: buttonRadius }}
        >
          اطلب الآن
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 px-3 py-2.5">
        {[0, 1, 2].map((index) => (
          <div key={index} style={{ border: `1px solid ${palette.border}`, borderRadius: radius, backgroundColor: palette.surface }}>
            <div className="h-8 w-full" style={{ backgroundColor: palette.border, borderRadius: `${radius} ${radius} 0 0` }} />
            <div className="space-y-1 p-1.5">
              <span className="block h-1.5 w-4/5 rounded-full" style={{ backgroundColor: palette.text, opacity: 0.75 }} />
              <span className="block h-1.5 w-1/2 rounded-full" style={{ backgroundColor: palette.primary }} />
            </div>
          </div>
        ))}
      </div>

      <div
        className="flex items-center justify-between px-3 py-2 text-[8px]"
        style={{ backgroundColor: palette.secondary, color: footerText }}
      >
        <span className="font-bold">{name}</span>
        <span style={{ opacity: 0.7 }}>
          {tokens?.chrome?.footer === "contact" ? "تواصل معنا" : tokens?.chrome?.footer === "links" ? "سياسات · تتبع" : "أعمدة التذييل"}
        </span>
      </div>
    </div>
  );
}