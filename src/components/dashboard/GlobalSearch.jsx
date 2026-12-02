import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CornerDownLeft, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Global command palette: Cmd/Ctrl+K opens it, typing filters every reachable
 * page plus a few quick actions. Nothing is fetched — the index is the nav.
 */
export default function GlobalSearch({ items = [], actions = [] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const results = useMemo(() => {
    const all = [...actions, ...items];
    const needle = query.trim();
    if (!needle) return all.slice(0, 9);
    return all.filter((item) => item.label.includes(needle) || item.to.includes(needle)).slice(0, 9);
  }, [actions, items, query]);

  const go = (item) => {
    if (!item) return;
    setOpen(false);
    navigate({ to: item.to });
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active] || results[0]);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-10 w-[230px] items-center gap-2 rounded-md border border-border bg-paper-2 px-3 text-[12.5px] text-muted-foreground transition-colors hover:bg-card hover:text-foreground lg:flex"
      >
        <Search className="h-4 w-4" strokeWidth={1.75} />
        بحث شامل…
        <kbd className="num ms-auto rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="بحث شامل"
        className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground lg:hidden"
      >
        <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden border-border bg-popover p-0 [&>button]:hidden">
          <DialogTitle className="sr-only">البحث الشامل</DialogTitle>
          <DialogDescription className="sr-only">ابحث في صفحات لوحة التحكم وانتقل إليها بسرعة.</DialogDescription>

          <div className="flex items-center gap-2 border-b border-border px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="ابحث عن صفحة، طلب، منتج…"
              aria-label="نص البحث"
              className="h-12 w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
              ESC
            </kbd>
          </div>

          <div className="max-h-[52vh] overflow-y-auto p-1.5">
            {results.length === 0 ? (
              <p className="px-3 py-8 text-center text-[12.5px] text-muted-foreground">لا نتائج مطابقة.</p>
            ) : (
              results.map((item, index) => (
                <button
                  key={`${item.to}-${item.label}`}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-[13px] transition-colors",
                    index === active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-paper-2",
                  )}
                >
                  {item.icon ? <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} /> : <Search className="h-4 w-4 shrink-0" />}
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.group ? <span className="shrink-0 text-[10.5px] text-muted-foreground">{item.group}</span> : null}
                  {index === active ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : null}
                </button>
              ))
            )}
          </div>

          <div className="flex items-center gap-4 border-t border-border bg-paper-2 px-4 py-2 text-[10.5px] text-muted-foreground">
            <span>↑ ↓ للتنقل</span>
            <span>Enter للفتح</span>
            <span className="ms-auto">⌘K لإغلاق البحث</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}