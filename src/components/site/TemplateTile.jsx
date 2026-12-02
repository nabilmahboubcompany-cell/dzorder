import { cn } from "@/lib/utils";

// معاينة مصغّرة تُبنى من بيانات القالب نفسه: الترتيب والترويسة والزوايا وشكل
// البطاقات تختلف فعلياً بين قالب وآخر، لا مجرّد تلوين لنسخة واحدة.
const rgba = (hex, alpha) => {
  const clean = String(hex || "#111111").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const radiusFor = (radius) => {
  if (radius === "sharp") return "rounded-none";
  if (radius === "crisp") return "rounded-[3px]";
  if (radius === "round") return "rounded-xl";
  return "rounded-md";
};

const HERO = {
  split: ["horizon", "split", "tech", "fresh", "techline", "market"],
  frame: ["aura", "luxe"],
  wide: ["maison"],
  waybill: ["waybill", "parcel"],
  block: ["block", "pulse"],
  mosaic: ["mosaic"],
};

const heroShape = (hero) =>
  Object.keys(HERO).find((key) => HERO[key].includes(hero)) || "type";

function Bar({ w, h = 3, color, className }) {
  return (
    <span
      className={cn("block", className)}
      style={{ width: w, height: h, backgroundColor: color, borderRadius: 2 }}
    />
  );
}

function Header({ template }) {
  const centered = template.header === "centered";
  const parcel = template.header === "parcel";
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-2 py-1.5",
        centered && "flex-col justify-center gap-1",
        parcel && "border-b border-dashed",
      )}
      style={parcel ? { borderColor: rgba(template.colors.secondary, 0.3) } : undefined}
    >
      <span
        className="text-[8px] font-bold leading-none"
        style={{ color: template.colors.primary }}
      >
        متجرك
      </span>
      <span className={cn("flex items-center gap-1", centered ? "mt-0.5" : "ms-auto")}>
        {[10, 8, 9].map((w, i) => (
          <Bar key={i} w={w} h={2} color={rgba(template.colors.secondary, 0.28)} />
        ))}
      </span>
    </div>
  );
}

function Hero({ template }) {
  const shape = heroShape(template.hero);
  const { primary, secondary, background } = template.colors;
  const media = `linear-gradient(135deg, ${rgba(primary, 0.16)}, ${rgba(secondary, 0.34)})`;

  if (shape === "split") {
    return (
      <div className="grid grid-cols-[1.05fr_0.95fr] items-center gap-2 px-2 py-2.5">
        <div className="space-y-1">
          <Bar w="70%" h={4} color={rgba(secondary, 0.8)} />
          <Bar w="52%" h={4} color={rgba(secondary, 0.55)} />
          <Bar w="84%" h={2} color={rgba(secondary, 0.26)} />
          <span
            className={cn("mt-1 inline-block px-2 py-1 text-[6.5px] font-bold text-white", radiusFor(template.radius))}
            style={{ backgroundColor: primary }}
          >
            تسوّق الآن
          </span>
        </div>
        <div className={cn("h-14 w-full", radiusFor(template.radius))} style={{ background: media }} />
      </div>
    );
  }

  if (shape === "frame") {
    return (
      <div className="px-2 py-2">
        <div
          className="flex h-[58px] flex-col items-center justify-center gap-1"
          style={{ border: `1px solid ${rgba(primary, 0.45)}` }}
        >
          <Bar w={46} h={4} color={rgba(primary, 0.75)} />
          <Bar w={30} h={2} color={rgba(secondary, 0.3)} />
        </div>
      </div>
    );
  }

  if (shape === "wide") {
    return (
      <div className="px-2 py-2">
        <div className={cn("h-11 w-full", radiusFor(template.radius))} style={{ background: media }} />
        <div className="mt-1.5 flex items-center justify-between">
          <Bar w={40} h={3} color={rgba(secondary, 0.7)} />
          <Bar w={16} h={2} color={rgba(secondary, 0.28)} />
        </div>
      </div>
    );
  }

  if (shape === "waybill") {
    return (
      <div className="px-2 py-2">
        <div
          className="p-1.5"
          style={{ border: `1px solid ${rgba(secondary, 0.28)}`, backgroundColor: background }}
        >
          <div className="flex items-center justify-between">
            <Bar w={26} h={3} color={rgba(secondary, 0.75)} />
            <span
              className="px-1 py-0.5 text-[5.5px] font-bold text-white"
              style={{ backgroundColor: primary }}
            >
              دفع عند الاستلام
            </span>
          </div>
          <div className="mt-1 flex gap-1.5">
            <div className="h-9 w-9 shrink-0" style={{ background: media }} />
            <div className="flex-1 space-y-1">
              <Bar w="80%" h={2} color={rgba(secondary, 0.24)} />
              <Bar w="60%" h={2} color={rgba(secondary, 0.24)} />
              <div className="border-t border-dashed pt-1" style={{ borderColor: rgba(secondary, 0.25) }}>
                <Bar w={22} h={2} color={rgba(secondary, 0.4)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (shape === "block") {
    return (
      <div className="px-2 py-2">
        <div
          className={cn("flex h-[56px] flex-col justify-end p-2", radiusFor(template.radius))}
          style={{ backgroundColor: primary }}
        >
          <Bar w="62%" h={4} color="rgba(255,255,255,0.92)" />
          <Bar w="38%" h={2} color="rgba(255,255,255,0.55)" className="mt-1" />
        </div>
      </div>
    );
  }

  if (shape === "mosaic") {
    return (
      <div className="grid grid-cols-3 gap-1 px-2 py-2">
        <div className="col-span-2 h-11" style={{ background: media }} />
        <div className="space-y-1">
          <div className="h-[20px] w-full" style={{ backgroundColor: rgba(primary, 0.35) }} />
          <div className="h-[20px] w-full" style={{ backgroundColor: rgba(secondary, 0.3) }} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-[58px] flex-col items-center justify-center gap-1 px-3 text-center"
      style={{ backgroundColor: rgba(primary, 0.06) }}
    >
      <Bar w="58%" h={4} color={rgba(secondary, 0.78)} />
      <Bar w="40%" h={2} color={rgba(secondary, 0.3)} />
    </div>
  );
}

function Card({ template }) {
  const { primary, secondary } = template.colors;
  const media = `linear-gradient(150deg, ${rgba(primary, 0.14)}, ${rgba(secondary, 0.26)})`;
  const radius = radiusFor(template.radius);
  const kind = template.card;

  if (kind === "overlay") {
    return (
      <div className={cn("relative h-14 overflow-hidden", radius)} style={{ background: media }}>
        <div className="absolute inset-x-1 bottom-1 flex items-end justify-between">
          <Bar w={22} h={2} color="rgba(255,255,255,0.9)" />
          <Bar w={12} h={2} color="rgba(255,255,255,0.75)" />
        </div>
      </div>
    );
  }

  if (kind === "editorial") {
    return (
      <div>
        <div className={cn("h-12 w-full", radius)} style={{ background: media }} />
        <div className="mt-1 flex items-center justify-between border-t pt-1" style={{ borderColor: rgba(secondary, 0.2) }}>
          <Bar w={20} h={2} color={rgba(secondary, 0.5)} />
          <Bar w={11} h={2} color={rgba(primary, 0.75)} />
        </div>
      </div>
    );
  }

  if (kind === "stamp") {
    return (
      <div className="relative">
        <div className={cn("h-12 w-full", radius)} style={{ background: media }} />
        <span
          className="absolute end-1 top-1 grid h-4 w-4 place-items-center rounded-full text-[5px] font-bold text-white"
          style={{ backgroundColor: primary }}
        >
          جديد
        </span>
        <div className="mt-1 flex items-center justify-between">
          <Bar w={18} h={2} color={rgba(secondary, 0.45)} />
          <Bar w={10} h={2} color={rgba(primary, 0.8)} />
        </div>
      </div>
    );
  }

  if (kind === "carton") {
    return (
      <div className="p-1" style={{ border: `1px dashed ${rgba(secondary, 0.3)}` }}>
        <div className="h-10 w-full" style={{ background: media }} />
        <Bar w="70%" h={2} color={rgba(secondary, 0.45)} className="mt-1" />
      </div>
    );
  }

  if (kind === "tile") {
    return (
      <div className="p-1" style={{ backgroundColor: rgba(primary, 0.05) }}>
        <div className={cn("h-10 w-full", radius)} style={{ background: media }} />
        <Bar w="64%" h={2} color={rgba(secondary, 0.45)} className="mt-1" />
      </div>
    );
  }

  if (kind === "bordered") {
    return (
      <div className={cn("border p-1", radius)} style={{ borderColor: rgba(secondary, 0.16) }}>
        <div className={cn("h-10 w-full", radius)} style={{ background: media }} />
        <Bar w="58%" h={2} color={rgba(secondary, 0.4)} className="mt-1" />
        <Bar w="34%" h={2} color={rgba(primary, 0.7)} className="mt-0.5" />
      </div>
    );
  }

  return (
    <div>
      <div className={cn("h-12 w-full", radius)} style={{ background: media }} />
      <Bar w="56%" h={2} color={rgba(secondary, 0.42)} className="mt-1" />
      <Bar w="30%" h={2} color={rgba(primary, 0.7)} className="mt-0.5" />
    </div>
  );
}

export default function TemplateTile({ template, className }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border", className)}>
      <div className="p-2.5" style={{ backgroundColor: template.colors.background }}>
        <div className="overflow-hidden rounded-[6px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
          <Header template={template} />
          <Hero template={template} />
          <div
            className={cn(
              "grid gap-1.5 px-2 pb-2 pt-1",
              template.layout === "showcase" ? "grid-cols-1" : "grid-cols-2",
            )}
          >
            <Card template={template} />
            {template.layout === "showcase" ? null : <Card template={template} />}
          </div>
        </div>
      </div>
    </div>
  );
}