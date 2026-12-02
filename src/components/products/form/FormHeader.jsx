import { Link } from "@tanstack/react-router";
import { CircleAlert, Loader2, Lock, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "details", label: "تفاصيل المنتج" },
  { key: "landing", label: "إضافة صفحة هبوط" },
];

export default function FormHeader({ tab, onTab, isNew, saving, canLanding, onSave, readiness }) {
  const percent = readiness?.percent ?? 0;
  const missing = readiness?.missing ?? [];

  return (
    <div className="sticky top-[68px] z-20 -mx-4 mb-5 border-b border-border bg-background/95 px-4 pt-3 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.4rem,1.2rem+0.7vw,1.85rem)] font-semibold leading-tight tracking-tight text-foreground">
            {isNew ? "إنشاء منتج" : "تعديل المنتج"}
          </h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            المحتوى والتسعير والمخزون في الوسط، والتنظيم والإعدادات في الجانب.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="h-9">
            <Link to="/products">إلغاء</Link>
          </Button>
          <Button className="h-9 gap-1.5" onClick={onSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isNew ? "إنشاء منتج" : "حفظ التعديلات"}
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-paper-3">
            <div
              className={cn("h-full rounded-full transition-[width] duration-300", percent >= 100 ? "bg-success" : "bg-primary")}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="num text-[11.5px] font-semibold text-foreground">جاهزية المنتج {percent}%</span>
        </div>
        {missing.length ? (
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <CircleAlert className="h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.75} />
            ينقص: {missing.join("، ")}
          </p>
        ) : (
          <p className="text-[11.5px] font-medium text-success">كل العناصر الأساسية مكتملة</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-1">
        {TABS.map((item) => {
          const locked = item.key === "landing" && !canLanding;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onTab(item.key)}
              className={cn(
                "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-[12.5px] font-medium transition-colors",
                tab === item.key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
              {locked ? <Lock className="h-3 w-3 text-muted-foreground" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}