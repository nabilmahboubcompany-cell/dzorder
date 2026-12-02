import { ArrowLeft } from "lucide-react";
import { Chip } from "@/components/admin/kit";
import { AREAS, AREA_STATUS, START_HERE } from "@/lib/roadmap";

export function RoadmapSummary() {
  const counts = Object.keys(AREA_STATUS).map((key) => ({
    key,
    label: AREA_STATUS[key].label,
    tone: AREA_STATUS[key].tone,
    count: AREAS.filter((area) => area.status === key).length,
  }));

  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <div className="rounded-lg bg-navy-900 p-5 text-navy-50 sm:p-7 lg:col-span-7">
        <p className="text-[13px] text-navy-300">ابدأ من هنا — أعلى أثر أولاً</p>
        <ol className="mt-4 divide-y divide-white/10">
          {START_HERE.map((item, index) => (
            <li key={item.label} className="flex items-start gap-3 py-2.5">
              <span className="num mt-0.5 w-5 shrink-0 text-[11px] text-navy-400">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium leading-6">{item.label}</p>
                <p className="text-[11.5px] text-navy-400">{item.why}</p>
              </div>
              <span className="shrink-0 rounded-full border border-white/20 px-2 py-0.5 text-[10.5px] text-navy-300">
                م{item.phase}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-3 lg:col-span-5">
        <div className="grid grid-cols-2 gap-3">
          {counts.map((item) => (
            <div key={item.key} className="rounded-lg border border-border bg-card p-4">
              <p className="text-[12px] text-muted-foreground">{item.label}</p>
              <p className="num mt-2 font-display text-[28px] font-semibold leading-none text-foreground">
                {item.count}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">من {AREAS.length} مجالات</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-semibold text-foreground">الترتيب</p>
            <ArrowLeft className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[12px] leading-6 text-muted-foreground">
            خمس مراحل متتابعة، كل مرحلة تُطلق بنواتها الصغيرة ثم تُوسّع بعد التحقق. لا تواريخ: الانتقال مشروط بتحقق
            معايير القبول.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Chip key={n} tone="neutral" dot={false}>
                المرحلة {n}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}