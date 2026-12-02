import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Pagination({ page = 1, pageCount = 1, onPageChange, className }) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <nav aria-label="ترقيم الصفحات" className={cn("flex items-center justify-center gap-1.5", className)}>
      <button
        type="button"
        onClick={() => onPageChange?.(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="السابق"
        className="grid h-9 w-9 place-items-center rounded-[8px] border border-border bg-card text-foreground transition-colors hover:bg-paper-2 disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
      {pages.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onPageChange?.(item)}
          aria-current={item === page ? "page" : undefined}
          className={cn(
            "h-9 min-w-9 rounded-[8px] px-2 text-[12.5px] font-semibold transition-colors",
            item === page
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-foreground hover:bg-paper-2",
          )}
        >
          {item}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange?.(Math.min(pageCount, page + 1))}
        disabled={page === pageCount}
        aria-label="التالي"
        className="grid h-9 w-9 place-items-center rounded-[8px] border border-border bg-card text-foreground transition-colors hover:bg-paper-2 disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
    </nav>
  );
}