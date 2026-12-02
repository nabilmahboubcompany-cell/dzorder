import { ArrowUpRight, Heart, Search, ShoppingBag, Store } from "lucide-react";

// نص مقروء فوق أي لون خلفية للقالب
function readable(hex) {
  const value = String(hex || "").replace("#", "");
  if (value.length !== 6) return "#0B0B0F";
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#0B0B0F" : "#FFFFFF";
}

export default function StoreDevice({ template }) {
  const colors = template?.colors || { primary: "#111111", secondary: "#4B4B4B", background: "#FFFFFF" };
  const accent = colors.primary || "#111111";
  const background = colors.background || "#FFFFFF";
  const ink = readable(background);
  const muted = `${ink}99`;
  const label = template?.label || "Atelier";

  return (
    <div className="dz-scene relative mx-auto w-full max-w-[600px] py-6">
      <div aria-hidden="true" className="absolute inset-x-8 top-10 h-40 rounded-[40px] bg-primary/10 blur-3xl" />

      <div className="dz-stage dz-tilt-soft relative">
        <div
          className="overflow-hidden rounded-[16px] border border-line-strong shadow-[0_50px_110px_-52px_rgba(15,23,42,0.55)] transition-colors duration-500"
          style={{ background, color: ink }}
        >
          <div className="flex items-center gap-2 border-b px-3 py-2" style={{ borderColor: `${ink}14` }}>
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: `${ink}33` }} />
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: `${ink}33` }} />
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: `${ink}33` }} />
            </span>
            <span className="mx-auto flex items-center gap-1 rounded px-2 py-0.5 text-[9px]" style={{ background: `${ink}0F`, color: muted }}>
              <Search className="h-2.5 w-2.5" /> nour.dzorder.app
            </span>
            <ShoppingBag className="h-3 w-3" style={{ color: muted }} />
          </div>

          <div className="px-4 pb-4 pt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-[15px] font-bold tracking-tight" style={{ color: ink }}>
                متجر النور
              </span>
              <span className="rounded px-2 py-0.5 text-[8.5px] font-semibold" style={{ background: `${accent}18`, color: accent }}>
                {label}
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between gap-4">
              <div className="max-w-[58%]">
                <p className="text-[8.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: muted }}>
                  New season
                </p>
                <h3 className="mt-1.5 font-display text-[26px] font-bold leading-[1.1] tracking-tight" style={{ color: ink }}>
                  أناقة تُشبهك
                </h3>
                <p className="mt-1.5 text-[10px] leading-relaxed" style={{ color: muted }}>
                  مجموعة مختارة، توصيل لكل الولايات، والدفع عند الاستلام.
                </p>
                <span
                  className="mt-2.5 inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[9.5px] font-semibold"
                  style={{ background: accent, color: readable(accent) }}
                >
                  تصفح المجموعة <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
              <div
                className="grid h-[92px] w-[92px] shrink-0 place-items-center rounded-lg"
                style={{ background: `${ink}0A` }}
              >
                <Store className="h-8 w-8" style={{ color: `${ink}55` }} strokeWidth={1.2} />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {["4,800", "3,200", "6,500"].map((price, index) => (
                <div key={price} className="rounded-lg border p-1.5" style={{ borderColor: `${ink}12` }}>
                  <div className="grid h-11 place-items-center rounded" style={{ background: `${ink}08` }}>
                    {index === 0 ? (
                      <ShoppingBag className="h-4 w-4" style={{ color: `${ink}55` }} strokeWidth={1.4} />
                    ) : index === 1 ? (
                      <Heart className="h-4 w-4" style={{ color: `${ink}55` }} strokeWidth={1.4} />
                    ) : (
                      <Store className="h-4 w-4" style={{ color: `${ink}55` }} strokeWidth={1.4} />
                    )}
                  </div>
                  <p className="num mt-1 text-[9px] font-bold" style={{ color: accent }}>
                    {price} دج
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* الهاتف: نفس المتجر على الجوال */}
        <div className="dz-lift-2 dz-tilt-phone absolute -bottom-8 -start-3 w-[138px] overflow-hidden rounded-[20px] border-[5px] border-navy-950 bg-white shadow-[0_40px_80px_-30px_rgba(15,23,42,0.6)] sm:-start-6">
          <div className="px-2 pb-2.5 pt-2" style={{ background }}>
            <div className="mx-auto mb-2 h-1 w-8 rounded-full" style={{ background: `${ink}22` }} />
            <div className="flex items-center justify-between">
              <span className="text-[8px] font-bold" style={{ color: ink }}>
                متجر النور
              </span>
              <ShoppingBag className="h-2.5 w-2.5" style={{ color: muted }} />
            </div>
            <div className="mt-1.5 grid h-14 place-items-center rounded" style={{ background: `${ink}0D` }}>
              <Store className="h-5 w-5" style={{ color: `${ink}44` }} strokeWidth={1.3} />
            </div>
            <p className="mt-1.5 text-[7.5px] font-bold" style={{ color: ink }}>
              إطلالة الموسم
            </p>
            <div className="mt-1 grid grid-cols-2 gap-1">
              {[0, 1].map((index) => (
                <div key={index} className="rounded border p-1" style={{ borderColor: `${ink}12` }}>
                  <div className="h-6 rounded" style={{ background: `${ink}08` }} />
                  <p className="num mt-0.5 text-[6.5px] font-bold" style={{ color: accent }}>
                    {index === 0 ? "4,800" : "3,200"} دج
                  </p>
                </div>
              ))}
            </div>
            <div
              className="mt-1.5 rounded py-1 text-center text-[7px] font-semibold"
              style={{ background: accent, color: readable(accent) }}
            >
              اطلب الآن
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}