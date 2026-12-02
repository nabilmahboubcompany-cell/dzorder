export const STATUS_COLORS = {
  green: { label: "أخضر", chip: "chip-success", hex: "#17804d" },
  blue: { label: "أزرق", chip: "chip-info", hex: "#2a5f9e" },
  purple: { label: "بنفسجي", chip: "bg-violet-100 text-violet-700", hex: "#6d28d9" },
  yellow: { label: "أصفر", chip: "chip-warning", hex: "#b45309" },
  orange: { label: "برتقالي", chip: "bg-orange-100 text-orange-700", hex: "#c2410c" },
  red: { label: "أحمر", chip: "chip-danger", hex: "#b23a28" },
  pink: { label: "وردي", chip: "bg-pink-100 text-pink-700", hex: "#be185d" },
  gray: { label: "رمادي", chip: "chip-neutral", hex: "#5f6e68" },
};

export const COLOR_KEYS = Object.keys(STATUS_COLORS);

export const SETTINGS_TABS = [
  { value: "profile", label: "الملف الشخصي" },
  { value: "plan", label: "الخطة والفوترة" },
  { value: "statuses", label: "الحالات المخصصة" },
  { value: "locations", label: "مواقع المخزون" },
  { value: "spam", label: "الحماية من السبام" },
  { value: "pixels", label: "البكسلات والتتبع" },
  { value: "domains", label: "النطاقات" },
];

export function usageTone(percent) {
  if (percent >= 100) return "bg-destructive";
  if (percent >= 80) return "bg-amber-500";
  return "bg-primary";
}

export function ColorDot({ color, className = "" }) {
  const meta = STATUS_COLORS[color] || STATUS_COLORS.gray;
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: meta.hex }}
    />
  );
}

export function StatusChip({ label, color }) {
  const meta = STATUS_COLORS[color] || STATUS_COLORS.gray;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.chip}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}