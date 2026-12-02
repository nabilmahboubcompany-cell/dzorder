import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Copy, Loader2, Merge, Tag, X } from "lucide-react";
import { Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const REASON_LABEL = {
  phone: "نفس الهاتف",
  product: "نفس المنتج",
  phone_product: "نفس الهاتف والمنتج",
};

export default function OrderDuplicatePanel({ order, duplicates, canWrite, busy, onMerge, onSaveTags }) {
  const [selected, setSelected] = useState([]);
  const [tagInput, setTagInput] = useState((order.tags || []).join("، "));
  const tags = order.tags || [];

  const toggle = (id) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const saveTags = () => {
    const next = tagInput
      .split(/[،,]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
    onSaveTags(next);
  };

  return (
    <Panel>
      <PanelHeader
        title="التكرار والوسوم"
        description={duplicates.length ? `${duplicates.length} طلب مشابه في آخر 7 أيام` : "لا تكرار داخل النافذة الزمنية"}
        action={
          duplicates.length ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
              <Copy className="h-3 w-3" /> تكرار محتمل
            </span>
          ) : null
        }
      />

      <div className="space-y-3 px-4 py-4 sm:px-5">
        {duplicates.length ? (
          <div className="space-y-1.5">
            {duplicates.map((row) => {
              const checked = selected.includes(row.id);
              return (
                <label
                  key={row.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-[12px] transition-colors",
                    checked ? "border-primary/40 bg-accent/60" : "border-border hover:bg-paper-2",
                  )}
                >
                  <span className="flex items-center gap-2">
                    {canWrite ? (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(row.id)}
                        className="h-3.5 w-3.5 accent-brand-600"
                        aria-label={`تحديد الطلب ${row.order_number}`}
                      />
                    ) : null}
                    <Link
                      to="/orders/$orderId"
                      params={{ orderId: row.id }}
                      className="num font-semibold text-foreground hover:text-primary"
                    >
                      {row.order_number}
                    </Link>
                    <span className="rounded-full bg-paper-3 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {REASON_LABEL[row.reason] || row.reason}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num text-[11.5px] text-muted-foreground">{formatMoney(row.total)}</span>
                    <span className="text-[10.5px] text-muted-foreground">{formatDate(row.created_date)}</span>
                    <StatusBadge status={row.status} />
                  </span>
                </label>
              );
            })}

            {canWrite ? (
              <Button
                size="sm"
                className="w-full gap-2"
                disabled={!selected.length || busy}
                onClick={() => {
                  onMerge(selected);
                  setSelected([]);
                }}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Merge className="h-3.5 w-3.5" />}
                دمج الطلبات المحددة في هذا الطلب
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground">لا يوجد تكرار بنفس الهاتف أو المنتج خلال آخر 7 أيام.</p>
        )}

        <div className="space-y-1.5 border-t border-border pt-3">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground">
            <Tag className="h-3.5 w-3.5" /> الوسوم
          </p>
          {tags.length ? (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          {canWrite ? (
            <div className="flex gap-1.5">
              <Input
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                placeholder="VIP، جملة، عميل صعب"
                className="h-8 text-[12px]"
              />
              <Button size="sm" variant="outline" className="h-8 shrink-0" disabled={busy} onClick={saveTags}>
                حفظ
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}