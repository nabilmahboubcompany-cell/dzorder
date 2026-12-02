import { BadgePercent, CalendarClock, LayoutTemplate, MapPin } from "lucide-react";
import { THEME_PRESETS } from "@/lib/theme-catalog";

// أرقام الرئيسية كلها قابلة للإثبات: 58 ولاية رسمية (جدول Wilaya)، عدد القوالب
// من كتالوج القوالب نفسه، صفر عمولة على الطلبات، و7 أيام تجربة افتراضية.
const WILAYAS_COUNT = 58;

const items = (trialDays) => [
  { icon: MapPin, value: `${WILAYAS_COUNT}`, label: "ولاية مغطاة بالتوصيل" },
  { icon: LayoutTemplate, value: `${THEME_PRESETS.length}`, label: "قالب متجر جاهز" },
  { icon: BadgePercent, value: "0%", label: "عمولة على الطلبات" },
  { icon: CalendarClock, value: `${trialDays}`, label: "أيام تجربة بلا بطاقة" },
];

export default function ProofStrip({ trialDays = 7 }) {
  return (
    <section aria-label="أرقام المنصة" className="border-y border-border bg-paper-2">
      <div className="container-page grid grid-cols-2 divide-x divide-x-reverse divide-border sm:grid-cols-4">
        {items(trialDays).map((item) => (
          <div key={item.label} className="flex items-center gap-3 px-4 py-5 sm:px-6">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border bg-card text-primary">
              <item.icon className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <span className="min-w-0">
              <span className="num block font-display text-[22px] font-bold leading-none tracking-tight text-foreground">
                {item.value}
              </span>
              <span className="mt-1 block truncate text-[11px] text-muted-foreground">{item.label}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}