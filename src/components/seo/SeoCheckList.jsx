import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, CircleAlert, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

const TONE = {
  done: { label: "مكتمل", className: "chip-success", Icon: Check },
  partial: { label: "ناقص", className: "chip-warning", Icon: Minus },
  missing: { label: "مفقود", className: "chip-danger", Icon: CircleAlert },
};

const statusOf = (progress) => (progress >= 0.999 ? "done" : progress > 0 ? "partial" : "missing");

// قائمة الفحوصات مجمّعة، وكل سطر يقود إلى الشاشة التي تُصلحه.
export default function SeoCheckList({ checks = [] }) {
  const groups = checks.reduce((acc, check) => {
    const list = acc.find((group) => group.label === check.group);
    if (list) list.items.push(check);
    else acc.push({ label: check.group, items: [check] });
    return acc;
  }, []);

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const done = group.items.filter((check) => statusOf(check.progress) === "done").length;
        return (
          <div key={group.label} className="rounded-xl border border-navy-100 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-navy-100 px-4 py-2.5">
              <p className="text-[12.5px] font-semibold text-navy-800">{group.label}</p>
              <span className="num text-[11px] text-navy-400">
                {done} / {group.items.length}
              </span>
            </div>
            <ul className="divide-y divide-navy-50">
              {group.items.map((check) => {
                const status = statusOf(check.progress);
                const tone = TONE[status];
                return (
                  <li key={check.key} className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={cn(
                        "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px]",
                        tone.className,
                      )}
                    >
                      <tone.Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-navy-800">{check.label}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">{check.hint}</p>
                    </div>
                    {status !== "done" ? (
                      <Link
                        to={check.fixTo}
                        className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border border-navy-200 px-2.5 py-1 text-[10.5px] font-semibold text-navy-600 hover:border-brand-300 hover:text-brand-700"
                      >
                        إصلاح <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", tone.className)}>
                        {tone.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}