import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";

const TONES = [
  { min: 80, color: "#17804D", label: "قوي" },
  { min: 55, color: "#8A5A14", label: "متوسط" },
  { min: 0, color: "#B23A28", label: "ضعيف" },
];

// نتيجة واحدة مفهومة: كم من الأساسيات مكتمل، وما أول ما يجب إصلاحه.
export default function SeoScoreCard({ score = 0, stats, storeUrl }) {
  const tone = TONES.find((item) => score >= item.min) || TONES[2];

  return (
    <Card className="border-navy-100 p-4">
      <div className="flex items-center gap-4">
        <div
          className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(${tone.color} ${Math.max(0, Math.min(100, score)) * 3.6}deg, #E6ECE7 0deg)` }}
        >
          <div className="grid h-[80px] w-[80px] place-items-center rounded-full bg-white">
            <span className="num text-[22px] font-extrabold leading-none" style={{ color: tone.color }}>
              {score}
            </span>
            <span className="mt-0.5 text-[9.5px] text-navy-400">من 100</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-navy-500">
            <Search className="h-3.5 w-3.5" /> جاهزية متجرك للبحث
          </p>
          <p className="mt-1 text-lg font-bold" style={{ color: tone.color }}>
            {tone.label}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-navy-500">
            الأساسيات التي تعتمد عليها محركات البحث: وصف واضح، صور، تصنيفات، وعناوين صفحات.
          </p>
          {storeUrl ? (
            <a
              href={storeUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block break-all text-[11px] font-semibold text-brand-700 hover:underline"
              dir="ltr"
            >
              {storeUrl}
            </a>
          ) : null}
        </div>
      </div>

      {stats ? (
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-navy-100 pt-3 text-center">
          <div>
            <p className="num text-[15px] font-bold text-navy-900">{stats.products}</p>
            <p className="text-[10px] text-navy-500">منتج</p>
          </div>
          <div>
            <p className="num text-[15px] font-bold text-navy-900">{stats.missing_image}</p>
            <p className="text-[10px] text-navy-500">بلا صورة</p>
          </div>
          <div>
            <p className="num text-[15px] font-bold text-navy-900">{stats.missing_short}</p>
            <p className="text-[10px] text-navy-500">بلا وصف قصير</p>
          </div>
        </div>
      ) : null}
    </Card>
  );
}