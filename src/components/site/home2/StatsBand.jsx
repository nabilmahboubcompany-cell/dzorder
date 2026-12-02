import CountUp from "@/components/site/CountUp";
import { THEME_PRESETS } from "@/lib/theme-catalog";

const STATS = [
  { value: 58, suffix: "", label: "ولاية مغطاة بالتوصيل" },
  { value: 6, suffix: "", label: "شركات توصيل مربوطة" },
  { value: THEME_PRESETS.length, suffix: "", label: "قالب متجر جاهز" },
  { value: 0, suffix: "%", label: "عمولة على الطلبات" },
];

/** شريط أرقام قصير تحت الهيرو — إثبات سريع قبل أي كلام. */
export default function StatsBand() {
  return (
    <section aria-label="أرقام المنصة" className="border-b border-border bg-card">
      <div className="container-page grid grid-cols-2 divide-x divide-x-reverse divide-border md:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="px-4 py-6 text-center md:px-6">
            <p className="num font-display text-[26px] font-bold leading-none tracking-tight text-foreground">
              <CountUp value={stat.value} />
              {stat.suffix}
            </p>
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}