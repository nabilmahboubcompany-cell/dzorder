import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, ClipboardCheck, Clock, Boxes, Undo2 } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { formatNumber } from "@/lib/constants";
import { cn } from "@/lib/utils";

// مرتّبة بالخطورة: المتأخر أولاً، ثم ما يوقف التشغيل، ثم المتابعة.
const ITEMS = [
  { key: "late", label: "طلبات متأخرة", hint: "أكثر من 48 ساعة دون إجراء", to: "/orders/intervention", icon: Clock, tone: "chip-danger", severity: 4 },
  { key: "pending", label: "طلبات بلا تأكيد", hint: "بانتظار مكالمة التأكيد", to: "/orders/confirm", icon: ClipboardCheck, tone: "chip-warning", severity: 3 },
  { key: "lowStock", label: "مخزون منخفض", hint: "منتجات تحتاج تعبئة", to: "/inventory", icon: Boxes, tone: "chip-warning", severity: 2 },
  { key: "returns", label: "مرتجعات معلقة", hint: "طلبات مرتجعة أو مرفوضة", to: "/orders", icon: Undo2, tone: "chip-info", severity: 1 },
];

/** "Needs your action" center — every row is a direct link to the queue that resolves it. */
export default function NeedsAction({ counts = {}, className }) {
  const total = ITEMS.reduce((sum, item) => sum + (Number(counts[item.key]) || 0), 0);
  // بحد أقصى خمسة عناصر، والخطورة تحدد الترتيب.
  const rows = ITEMS.slice()
    .sort((a, b) => b.severity - a.severity)
    .filter((item) => (Number(counts[item.key]) || 0) > 0 || total === 0)
    .slice(0, 5);

  return (
    <Panel className={cn("flex flex-col", className)}>
      <PanelHeader
        title="يحتاج إجراءك"
        description={total > 0 ? `${formatNumber(total)} عنصراً بانتظارك` : "لا شيء معلّق الآن"}
      />
      {total === 0 ? (
        <div className="flex items-center gap-2.5 border-b border-border bg-accent px-4 py-2.5 text-[12px] font-medium text-accent-foreground sm:px-5">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
          كل شيء تحت السيطرة، لا يوجد ما يحتاج تدخلاً.
        </div>
      ) : null}
      <div className="divide-y divide-border">
        {rows.map((item) => {
          const count = Number(counts[item.key]) || 0;
          return (
            <Link
              key={item.key}
              to={item.to}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-paper-2 sm:px-5"
            >
              <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", count > 0 ? item.tone : "chip-neutral")}>
                <item.icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{item.label}</p>
                <p className="truncate text-[11px] text-muted-foreground">{item.hint}</p>
              </div>
              <span className={cn("num text-[15px] font-bold", count > 0 ? "text-foreground" : "text-muted-foreground/60")}>
                {formatNumber(count)}
              </span>
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-line-strong transition-colors group-hover:text-primary" />
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}