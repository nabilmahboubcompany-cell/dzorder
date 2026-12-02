import { useState } from "react";
import { Loader2, UserRound } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime } from "@/lib/constants";

export function OrderAssignmentPanel({ order, assignees, canWrite, onAssign, busy }) {
  const [selected, setSelected] = useState(order.assigned_to_id || "");

  return (
    <Panel>
      <PanelHeader
        title="المسؤول عن الطلب"
        description={order.assigned_to_name ? `مُسند إلى ${order.assigned_to_name}` : "لم يُسند بعد"}
      />
      <div className="space-y-3 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2 rounded-md bg-paper-2 px-3 py-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-rail text-white">
            <UserRound className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold text-foreground">
              {order.assigned_to_name || "غير مُسند"}
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              {order.assigned_at ? `منذ ${formatDateTime(order.assigned_at)}` : "أسنِده ليظهر في لوحة العامل"}
            </p>
          </div>
        </div>

        {!canWrite ? (
          <p className="text-[11.5px] text-muted-foreground">صلاحية العرض فقط.</p>
        ) : assignees.length === 0 ? (
          <p className="text-[11.5px] leading-6 text-muted-foreground">
            لا يوجد عضو فريق نشط بصلاحية إدارة الطلبات. أضف عضواً من صفحة الفريق ليتم الإسناد تلقائياً.
          </p>
        ) : (
          <>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger>
                <SelectValue placeholder="اختر عضواً" />
              </SelectTrigger>
              <SelectContent>
                {assignees.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1"
                disabled={busy}
                onClick={() => onAssign(selected || null)}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                إسناد
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                disabled={busy}
                onClick={() => onAssign(null)}
              >
                توزيع تلقائي
              </Button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}