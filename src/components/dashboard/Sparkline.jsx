import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Dependency-free micro chart for KPI cards. Renders nothing but a tiny SVG,
 * so the dashboard stays light and the charts below can load lazily.
 */
export default function Sparkline({ values = [], tone = "primary", className }) {
  const gradientId = useId();
  const series = values.map((value) => Number(value) || 0);

  if (series.length < 2) {
    return <div className={cn("h-8 w-16 rounded bg-paper-3", className)} aria-hidden="true" />;
  }

  const max = Math.max(...series);
  const min = Math.min(...series);
  const span = max - min || 1;
  const step = 100 / (series.length - 1);
  const points = series.map((value, index) => {
    const x = index * step;
    const y = 30 - ((value - min) / span) * 26;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const stroke = tone === "danger" ? "hsl(var(--destructive))" : "hsl(var(--primary))";

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className={cn("h-8 w-16 overflow-visible", className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,32 ${points.join(" ")} 100,32`} fill={`url(#${gradientId})`} />
      <polyline points={points.join(" ")} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}