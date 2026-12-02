import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Newer templates borrow the closest preview composition so every card shows a
// realistic mini storefront instead of an empty placeholder.
const PREVIEW_HERO = {
  aura: "luxe",
  pulse: "block",
  maison: "editorial",
  fresh: "split",
  techline: "tech",
};

function Hero({ template }) {
  const { primary, secondary, background } = template.colors;
  const solid = `linear-gradient(120deg, ${primary}, ${secondary})`;
  const hero = PREVIEW_HERO[template.hero] || template.hero;

  if (hero === "split") {
    return (
      <div className="grid grid-cols-2 gap-1.5 px-2 py-2" style={{ backgroundColor: background }}>
        <div className="flex flex-col justify-center gap-1">
          <span className="block h-1.5 w-9 rounded-full" style={{ backgroundColor: primary }} />
          <span className="block h-1 w-7 rounded-full" style={{ backgroundColor: secondary, opacity: 0.25 }} />
          <span className="mt-0.5 block h-2 w-7 rounded-sm" style={{ backgroundColor: primary }} />
        </div>
        <div className="h-11 rounded-md" style={{ background: solid }} />
      </div>
    );
  }

  if (hero === "editorial") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-3" style={{ backgroundColor: background }}>
        <span className="h-1 w-8 rounded-full" style={{ backgroundColor: secondary, opacity: 0.25 }} />
        <span className="h-1.5 w-14 rounded-full" style={{ backgroundColor: primary }} />
        <span className="mt-0.5 h-5 w-full max-w-[80%] rounded-sm" style={{ background: solid, opacity: 0.9 }} />
      </div>
    );
  }

  if (hero === "block") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-3" style={{ backgroundColor: primary }}>
        <span className="h-1.5 w-14 rounded-full bg-white/90" />
        <span className="h-1 w-9 rounded-full bg-white/50" />
        <span className="mt-0.5 h-2 w-8 rounded-sm bg-white" />
      </div>
    );
  }

  if (hero === "spotlight") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-3" style={{ background: `linear-gradient(150deg, ${secondary}, ${primary})` }}>
        <span className="h-1 w-7 rounded-full bg-white/50" />
        <span className="h-1.5 w-14 rounded-full bg-white/90" />
        <span className="mt-0.5 h-2 w-9 rounded-full bg-white" />
      </div>
    );
  }

  if (hero === "parcel") {
    return (
      <div className="grid grid-cols-2 gap-1.5 px-2 py-2" style={{ backgroundColor: background }}>
        <div className="flex flex-col justify-center gap-1">
          <span className="h-1 w-6 rounded-sm" style={{ backgroundColor: secondary, opacity: 0.35 }} />
          <span className="h-1.5 w-9 rounded-sm" style={{ backgroundColor: primary }} />
          <span className="mt-0.5 h-2 w-8 rounded-sm" style={{ backgroundColor: primary }} />
        </div>
        <div className="overflow-hidden rounded-sm border" style={{ borderColor: secondary, opacity: 0.85 }}>
          <span className="block h-4 w-full" style={{ backgroundColor: "#f1f2f4" }} />
          <span className="block h-2 w-full" style={{ backgroundColor: secondary }} />
        </div>
      </div>
    );
  }

  if (hero === "waybill") {
    return (
      <div style={{ backgroundColor: background }}>
        <div className="space-y-1 px-2 py-2">
          <span className="block h-1 w-5 rounded-sm" style={{ backgroundColor: secondary, opacity: 0.35 }} />
          <span className="block h-1.5 w-12 rounded-sm" style={{ backgroundColor: secondary }} />
          <span className="mt-0.5 block h-1.5 w-7 rounded-sm" style={{ backgroundColor: primary }} />
        </div>
        <div className="h-1 w-full" style={{ backgroundColor: secondary }} />
        <div className="grid h-4 grid-cols-4" style={{ backgroundColor: "#f1f2f4" }}>
          <span />
          <span className="border-s" style={{ borderColor: secondary, opacity: 0.18 }} />
          <span className="border-s" style={{ borderColor: secondary, opacity: 0.18 }} />
          <span className="border-s" style={{ borderColor: secondary, opacity: 0.18 }} />
        </div>
      </div>
    );
  }

  if (hero === "route") {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-3" style={{ backgroundColor: background }}>
        <span className="h-1.5 w-12 rounded-sm" style={{ backgroundColor: primary }} />
        <div className="relative w-16">
          <span className="absolute inset-x-0 top-1 border-t border-dashed" style={{ borderColor: secondary, opacity: 0.5 }} />
          <span className="relative flex justify-between">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="block h-2 w-2 rounded-full border"
                style={{ borderColor: secondary, backgroundColor: background }}
              />
            ))}
          </span>
        </div>
      </div>
    );
  }

  if (hero === "luxe") {
    return (
      <div className="grid grid-cols-2 gap-1.5 px-2 py-2" style={{ backgroundColor: background }}>
        <div className="flex flex-col justify-center gap-1">
          <span className="h-1 w-5" style={{ backgroundColor: secondary, opacity: 0.6 }} />
          <span className="h-1.5 w-11" style={{ backgroundColor: primary }} />
          <span className="h-1 w-8" style={{ backgroundColor: secondary, opacity: 0.3 }} />
          <span className="mt-0.5 h-2 w-6" style={{ backgroundColor: primary }} />
        </div>
        <div className="p-0.5" style={{ border: `1px solid ${secondary}33` }}>
          <div className="h-full min-h-10 w-full" style={{ background: solid }} />
        </div>
      </div>
    );
  }

  if (hero === "minimal") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-3" style={{ backgroundColor: background }}>
        <span className="h-0.5 w-4" style={{ backgroundColor: secondary, opacity: 0.3 }} />
        <span className="h-1.5 w-14" style={{ backgroundColor: primary, opacity: 0.85 }} />
        <div className="flex items-center gap-1">
          <span className="h-px w-3" style={{ backgroundColor: secondary, opacity: 0.35 }} />
          <span className="h-0.5 w-4" style={{ backgroundColor: primary }} />
          <span className="h-px w-3" style={{ backgroundColor: secondary, opacity: 0.35 }} />
        </div>
        <span className="mt-0.5 h-5 w-[85%]" style={{ backgroundColor: secondary, opacity: 0.14 }} />
      </div>
    );
  }

  if (hero === "tech") {
    return (
      <div className="px-2 py-2" style={{ backgroundColor: secondary }}>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="flex flex-col justify-center gap-1">
            <span className="h-1.5 w-4 rounded-full bg-white/25" />
            <span className="h-1.5 w-11 rounded-sm bg-white/90" />
            <span className="h-1 w-8 rounded-sm bg-white/35" />
            <span className="mt-0.5 h-2 w-7 rounded-sm" style={{ backgroundColor: primary }} />
          </div>
          <div className="rounded-md border border-white/15 bg-white/10 p-0.5">
            <div className="h-full min-h-9 w-full rounded-sm bg-white/25" />
          </div>
        </div>
      </div>
    );
  }

  if (hero === "market") {
    return (
      <div style={{ backgroundColor: background }}>
        <div className="flex items-center justify-between px-2 py-1" style={{ backgroundColor: primary }}>
          <span className="h-1 w-7 rounded-full bg-white/90" />
          <span className="h-1 w-4 rounded-full bg-white/55" />
        </div>
        <div className="grid grid-cols-[1.3fr_1fr] gap-1 p-1.5">
          <div className="h-9 rounded-md" style={{ background: solid }} />
          <div className="rounded-md p-1" style={{ border: `1px solid ${secondary}22`, backgroundColor: "#fff" }}>
            <span className="block h-1 w-full rounded-full" style={{ backgroundColor: secondary, opacity: 0.35 }} />
            <span className="mt-1 block h-1.5 w-2/3 rounded-sm" style={{ backgroundColor: primary }} />
          </div>
        </div>
        <div className="flex gap-1 px-1.5 pb-2">
          {[0, 1, 2].map((pill) => (
            <span key={pill} className="h-1.5 flex-1 rounded-sm" style={{ backgroundColor: secondary, opacity: 0.14 }} />
          ))}
        </div>
      </div>
    );
  }

  if (hero === "mosaic") {
    return (
      <div className="grid grid-cols-3 gap-1 px-2 py-2" style={{ backgroundColor: background }}>
        <div className="col-span-2 row-span-2 flex flex-col justify-between gap-1 rounded-lg p-1.5" style={{ backgroundColor: primary }}>
          <span className="h-1 w-4 rounded-full bg-white/40" />
          <span className="h-1.5 w-11 rounded-sm bg-white/90" />
          <span className="h-2 w-6 rounded-full bg-white" />
        </div>
        <div className="h-6 rounded-lg" style={{ background: solid }} />
        <div className="h-6 rounded-lg" style={{ backgroundColor: secondary }} />
      </div>
    );
  }

  return (
    <div className="relative h-12 w-full" style={{ background: solid }}>
      <span className="absolute bottom-1.5 start-2 h-1.5 w-10 rounded-full bg-white/85" />
      <span className="absolute bottom-3.5 start-2 h-1 w-6 rounded-full bg-white/50" />
    </div>
  );
}

function MiniStore({ template }) {
  const { primary, secondary, background } = template.colors;
  const crisp = template.radius === "crisp";
  const sharp = template.radius === "sharp";
  const round = template.radius === "round";
  const cardRadius = crisp ? "rounded-[2px]" : sharp ? "rounded-none" : round ? "rounded-lg" : "rounded-md";

  return (
    <div className="overflow-hidden rounded-lg border border-black/5" style={{ backgroundColor: background }}>
      {/* mini header */}
      <div
        className="flex items-center gap-1.5 px-2 py-1.5"
        style={{ borderBottom: `1px solid ${crisp ? secondary : "rgba(0,0,0,0.06)"}` }}
      >
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: primary }} />
        <span className="h-1 w-6 rounded-full" style={{ backgroundColor: secondary, opacity: 0.5 }} />
        <span className="ms-auto h-2.5 w-7 rounded-full" style={{ backgroundColor: primary }} />
      </div>

      <Hero template={template} />

      {/* mini trust row */}
      <div className="grid grid-cols-3 gap-1 px-2 py-1.5" style={{ borderTop: `1px solid rgba(0,0,0,0.06)` }}>
        {[0, 1, 2].map((cell) => (
          <span key={cell} className="h-1 rounded-full" style={{ backgroundColor: secondary, opacity: 0.18 }} />
        ))}
      </div>

      {/* mini products */}
      <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
        {[0, 1].map((tile) => (
          <div key={tile} className={cn("overflow-hidden bg-white", cardRadius)} style={{ border: "1px solid rgba(0,0,0,0.06)" }}>
            <div className="aspect-[4/3]" style={{ backgroundColor: `${primary}14` }} />
            <div className="space-y-1 p-1">
              <span className="block h-1 w-full rounded-full" style={{ backgroundColor: secondary, opacity: 0.3 }} />
              <span className="block h-1 w-2/3 rounded-full" style={{ backgroundColor: primary }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TemplateCard({ template, active, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        "group rounded-lg border p-1.5 text-right transition-all",
        active
          ? "border-primary bg-accent/60 ring-1 ring-primary/30"
          : "border-border bg-card hover:border-primary/40 hover:shadow-sm",
      )}
    >
      <div className="transition-transform duration-300 group-hover:-translate-y-0.5">
        <MiniStore template={template} />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
        <span className="truncate text-[12px] font-semibold text-foreground">{template.label}</span>
        {active ? (
          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
        ) : null}
      </div>
      <p className="px-0.5 pb-0.5 text-[10px] text-muted-foreground">{template.origin}</p>
    </button>
  );
}