import { Link } from "@tanstack/react-router";
import { Clock3, Loader2, PhoneOff, RotateCcw, UserRoundCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { confirmationMeta, formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const KIND_META = {
  rejected: { icon: XCircle, label: "مرفوض", tone: "text-red-600" },
  no_answer: { icon: PhoneOff, label: "بلا جواب", tone: "text-navy-500" },
  stalled: { icon: Clock3, label: "راكد +24س", tone: "text-amber-600" },
};

export default function InterventionCard({ order, kind, assignees, canWrite, busy, onRetry, onAssign }) {
  const meta = KIND_META[kind] || KIND_META.rejected;
  const Icon = meta.icon;

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to="/orders/$orderId"
              params={{ orderId: order.id }}
              className="num text-[12.5px] font-semibold text-foreground hover:text-primary"
            >
              {order.order_number}
            </Link>
            <span className={cn("inline-flex items-center gap-1 text-[10.5px] font-semibold", meta.tone)}>
              <Icon className="h-3 w-3" /> {meta.label}
            </span>
            <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {confirmationMeta(order.confirmation_status).label}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
            {order.customer_name} — <span dir="ltr">{order.phone}</span>
          </p>
          <p className="text-[10.5px] text-muted-foreground">
            {order.assigned_to_name ? `مسند إلى ${order.assigned_to_name}` : "بدون إسناد"} · {order.call_attempts || 0} محاولة ·{" "}
            {order.age_hours || 0} ساعة
          </p>
        </div>
        <span className="num text-[12.5px] font-semibold text-foreground">{formatMoney(order.total)}</span>
      </div>

      {canWrite ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-[11.5px]" disabled={busy} onClick={() => onRetry(order, "")}>
            <RotateCcw className="h-3 w-3" /> إعادة محاولة
          </Button>
          <Select value="" onValueChange={(memberId) => onAssign(order, memberId)}>
            <SelectTrigger className="h-7 w-auto min-w-[150px] gap-1 px-2 text-[11.5px]" disabled={busy || !assignees.length}>
              <UserRoundCheck className="h-3 w-3" />
              <SelectValue placeholder="إعادة إسناد" />
            </SelectTrigger>
            <SelectContent>
              {assignees.map((member) => (
                <SelectItem key={member.id} value={member.id} className="text-[12px]">
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" /> : null}
        </div>
      ) : null}
    </div>
  );
}