import { LANDING_DESIGNS } from "@/lib/landing-designs";
import { cn } from "@/lib/utils";

// A miniature wireframe of each design's real composition, so the choice is
// read at a glance instead of from a paragraph of copy.
const BLOCKS = {
  offer_hero: "h-9 rounded-sm bg-navy-900/85",
  banner: "h-6 rounded-sm bg-brand-500/70",
  benefits: "h-6 rounded-sm bg-navy-100 grid grid-cols-3 gap-1 p-1 [&>i]:rounded-[2px] [&>i]:bg-white",
  media_text: "h-7 rounded-sm bg-navy-100 grid grid-cols-2 gap-1 p-1 [&>i]:rounded-[2px] [&>i]:bg-white",
  faq: "h-5 rounded-sm bg-navy-50 border border-navy-100",
  text: "h-4 rounded-sm bg-navy-50",
  order_form: "h-10 rounded-sm border border-dashed border-brand-400 bg-brand-50",
};

const MAX_BLOCKS = 6;

function Wireframe({ flow }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-white p-2">
      {flow.slice(0, MAX_BLOCKS).map((type, index) => (
        <div key={`${type}-${index}`} className={cn("w-full", BLOCKS[type] || "h-4 rounded-sm bg-navy-50")}>
          {type === "benefits" ? (
            <>
              <i />
              <i />
              <i />
            </>
          ) : null}
          {type === "media_text" ? (
            <>
              <i />
              <i />
            </>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function LandingDesignPicker({ value, onChange }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {LANDING_DESIGNS.map((design) => {
        const active = design.value === value;
        return (
          <button
            key={design.value}
            type="button"
            onClick={() => onChange(design.value)}
            className={cn(
              "rounded-xl border bg-white p-2.5 text-right transition",
              active
                ? "border-brand-500 ring-2 ring-brand-500/20"
                : "border-navy-100 hover:border-navy-300",
            )}
          >
            <Wireframe flow={design.flow} />
            <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
              <span className="text-[12.5px] font-semibold text-navy-900">{design.label}</span>
              <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] text-navy-500">
                {design.tagline}
              </span>
            </div>
            <p className="mt-1 px-0.5 text-[11px] leading-relaxed text-navy-500">{design.description}</p>
          </button>
        );
      })}
    </div>
  );
}