import { Check, Laptop, Smartphone, Tablet } from "lucide-react";

const points = [
  "نفس اللوحة والأرقام على الهاتف والتابلت والحاسوب",
  "نقطة البيع والباركود مصمّمان للاستعمال باللمس",
  "تصدير، طباعة وصل، وواتساب من أي شاشة",
];

function MiniPanel({ compact }) {
  return (
    <div className="flex h-full gap-1.5 p-1.5">
      {compact ? null : (
        <div className="flex w-6 shrink-0 flex-col gap-1 rounded bg-white/[0.08] p-1">
          {[0, 1, 2, 3].map((row) => (
            <span key={row} className="h-1 w-full rounded-full bg-white/25" />
          ))}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex gap-1.5">
          <span className="h-4 flex-1 rounded bg-white/20" />
          <span className="h-4 flex-1 rounded bg-white/12" />
        </div>
        <div className="flex-1 space-y-1 rounded bg-white/[0.06] p-1.5">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-1.5">
              <span className="h-1.5 flex-1 rounded-full bg-white/18" />
              <span className="h-1.5 w-4 rounded-full bg-success/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ResponsiveBand() {
  return (
    <section aria-label="العمل على كل الأجهزة" className="border-b border-border bg-navy-950 py-16 text-white lg:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-success">على كل شاشة</p>
          <h2 className="mt-4 font-display text-[clamp(1.7rem,3.8vw,2.7rem)] font-bold leading-[1.16] tracking-tight">
            نفس المنصة…
            <br />
            على الهاتف، التابلت، والحاسوب
          </h2>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-white/60">
            الطلبات تجيك في الطريق، التأكيد يتدار من الهاتف، والتقارير تتراجع على الحاسوب — نفس البيانات، نفس
            السرعة، بلا تطبيق تسنّاه.
          </p>
          <ul className="mt-6 space-y-2">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-white/70">
                <Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-success" strokeWidth={3} />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-end justify-center gap-3 sm:gap-5">
          <div className="w-[30%] max-w-[150px]">
            <div className="overflow-hidden rounded-[18px] border border-white/20 bg-white/[0.05] p-1 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)]">
              <div className="h-24 rounded-[14px] bg-white/[0.04] sm:h-32">
                <MiniPanel compact />
              </div>
            </div>
            <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-white/45">
              <Smartphone className="h-3 w-3" /> هاتف
            </p>
          </div>

          <div className="w-[38%] max-w-[210px]">
            <div className="overflow-hidden rounded-[16px] border border-white/20 bg-white/[0.05] p-1.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)]">
              <div className="h-28 rounded-[12px] bg-white/[0.04] sm:h-36">
                <MiniPanel />
              </div>
            </div>
            <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-white/45">
              <Tablet className="h-3 w-3" /> تابلت
            </p>
          </div>

          <div className="w-[46%] max-w-[280px]">
            <div className="overflow-hidden rounded-lg border border-white/20 bg-white/[0.05] p-1.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)]">
              <div className="h-32 rounded bg-white/[0.04] sm:h-44">
                <MiniPanel />
              </div>
            </div>
            <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-white/45">
              <Laptop className="h-3 w-3" /> حاسوب
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}