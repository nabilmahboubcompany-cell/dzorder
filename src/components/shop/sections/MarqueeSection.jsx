import { cn } from "@/lib/utils";

const SPEEDS = { slow: "40s", normal: "24s", fast: "14s" };

export default function MarqueeSection({ section }) {
  const v = section.values || {};
  const text = String(v.text || "").trim();
  if (!text) return null;

  return (
    <section className="mt-6 overflow-hidden border-y border-black/5">
      <div
        className={cn("flex w-max animate-marquee items-center gap-6 py-2.5", v.tone ? "text-white" : "text-black/70")}
        style={{
          animationDuration: SPEEDS[v.speed] || SPEEDS.normal,
          backgroundColor: v.tone ? "var(--shop-primary)" : "transparent",
        }}
      >
        {Array.from({ length: 8 }).map((_, index) => (
          <span key={index} className="whitespace-nowrap text-[12px] font-semibold tracking-wide">
            {text}
          </span>
        ))}
      </div>
    </section>
  );
}