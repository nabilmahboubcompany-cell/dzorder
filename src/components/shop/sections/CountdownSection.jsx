import { useEffect, useState } from "react";
import SectionHeading from "@/components/shop/SectionHeading";
import { lookFor, radiusClassFor } from "@/lib/storefront-theme";
import { cn } from "@/lib/utils";

const pad = (value) => String(value).padStart(2, "0");

function remaining(endsAt) {
  if (!endsAt) return null;
  const target = new Date(`${endsAt}T23:59:59`).getTime();
  if (!Number.isFinite(target)) return null;
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

export default function CountdownSection({ section, theme }) {
  const v = section.values || {};
  const [left, setLeft] = useState(null);

  useEffect(() => {
    setLeft(remaining(v.ends_at));
    const timer = setInterval(() => setLeft(remaining(v.ends_at)), 1000);
    return () => clearInterval(timer);
  }, [v.ends_at]);

  const look = lookFor(theme);
  const blocks = left
    ? [
        { value: left.days, label: "يوم" },
        { value: left.hours, label: "ساعة" },
        { value: left.minutes, label: "دقيقة" },
        { value: left.seconds, label: "ثانية" },
      ]
    : [];

  return (
    <section className={cn("pt-8", look.section)}>
      <SectionHeading title={v.title} description={v.subtitle} theme={theme} />
      <div className={cn("mt-4 flex flex-wrap items-center gap-2 bg-[color:var(--shop-card)] p-4", look.card, radiusClassFor(theme))}>
        {blocks.length ? (
          blocks.map((block) => (
            <div key={block.label} className="min-w-[62px] rounded-md bg-black/5 px-3 py-2 text-center">
              <p className="num text-xl font-extrabold" style={{ color: "var(--shop-primary)" }}>
                {pad(block.value)}
              </p>
              <p className={cn("text-[10px]", look.muted)}>{block.label}</p>
            </div>
          ))
        ) : (
          <p className={cn("text-[12px]", look.muted)}>حدّد تاريخ انتهاء العرض في المحرر.</p>
        )}
        {v.cta_label ? (
          <a
            href={v.cta_href || "#product-order"}
            className="ms-auto inline-flex items-center rounded-full px-4 py-2 text-[12.5px] font-semibold text-white"
            style={{ backgroundColor: "var(--shop-primary)" }}
          >
            {v.cta_label}
          </a>
        ) : null}
      </div>
    </section>
  );
}