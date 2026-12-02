import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// مجموعة مطوية داخل لوحة الخصائص: عنوان واضح، فتح/إغلاق، ومحتوى لا يخرج عن العرض.
export default function InspectorGroup({ title, hint, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-md border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-start"
      >
        <span className="min-w-0">
          <span className="block text-[12px] font-semibold text-foreground">{title}</span>
          {hint ? <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{hint}</span> : null}
        </span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      {open ? <div className="border-t border-border px-3 py-3">{children}</div> : null}
    </div>
  );
}