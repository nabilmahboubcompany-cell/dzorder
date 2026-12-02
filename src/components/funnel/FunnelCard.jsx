import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, GitBranch, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const statusMeta = (status) =>
  status === "published"
    ? { label: "منشور", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" }
    : { label: "مسودة", tone: "bg-amber-50 text-amber-700 border-amber-200" };

export default function FunnelCard({ funnel, onDelete, busy }) {
  const meta = statusMeta(funnel.status);
  const conversion = funnel.views ? Math.round((funnel.orders / funnel.views) * 1000) / 10 : 0;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-[14px] font-semibold text-foreground">{funnel.name}</p>
          <span className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-medium", meta.tone)}>{meta.label}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <GitBranch className="h-3 w-3" />
            {funnel.steps} خطوات
          </span>
          <span className="num">{funnel.views} زيارة</span>
          <span className="num">{funnel.orders} طلب</span>
          <span className="num">{conversion}% تحويل</span>
          <span className="num font-semibold text-foreground">{formatMoney(funnel.revenue)}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {funnel.status === "published" ? (
          <Button asChild size="sm" variant="ghost" className="h-8 gap-1.5 rounded-md text-[12px]">
            <a href={`/f/${funnel.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" /> فتح
            </a>
          </Button>
        ) : null}
        <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-md text-[12px]">
          <Link to="/funnels/$funnelId" params={{ funnelId: funnel.id }}>
            <ArrowLeft className="h-3.5 w-3.5" /> تحرير
          </Link>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() => onDelete(funnel)}
          className="h-8 gap-1.5 rounded-md text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" /> حذف
        </Button>
      </div>
    </div>
  );
}