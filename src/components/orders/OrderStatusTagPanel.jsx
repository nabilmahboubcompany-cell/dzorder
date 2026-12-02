import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Tag, XCircle } from "lucide-react";
import {
  cancelOrderWithReason,
  getOrderTagPanel,
  setOrderStatusTag,
} from "@/lib/order-edit-fns";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { StatusChip } from "@/components/settings/shared";

const NONE = "__none__";

export default function OrderStatusTagPanel({ order, canWrite }) {
  const queryClient = useQueryClient();
  const fetchPanel = useServerFn(getOrderTagPanel);
  const saveTag = useServerFn(setOrderStatusTag);
  const cancelOrder = useServerFn(cancelOrderWithReason);
  const [openCancel, setOpenCancel] = useState(false);
  const [reasonId, setReasonId] = useState("");
  const [note, setNote] = useState("");

  const { data } = useQuery({
    queryKey: ["order-tag", order.id],
    queryFn: () => fetchPanel({ data: { order_id: order.id } }),
  });

  const tagMutation = useMutation({
    mutationFn: (statusId) => saveTag({ data: { order_id: order.id, status_id: statusId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order-tag", order.id] });
      queryClient.invalidateQueries({ queryKey: ["order", order.id] });
      toast.success("تم تحديث علامة الحالة");
    },
    onError: (error) => toast.error(error?.message || "تعذر تحديث العلامة"),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder({ data: { order_id: order.id, reason_id: reasonId, note } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      setOpenCancel(false);
      setReasonId("");
      setNote("");
      toast.success(`تم إلغاء الطلب — ${result.reason}`);
    },
    onError: (error) => toast.error(error?.message || "تعذر إلغاء الطلب"),
  });

  const enabled = data?.enabled === true;
  const statuses = data?.statuses ?? [];
  const reasons = data?.reasons ?? [];
  const tag = data?.tag;
  const cancellation = data?.cancellation;
  const cancellable = !["cancelled", "delivered", "returned"].includes(order.status);

  return (
    <Panel>
      <PanelHeader
        title="علامة الحالة والإلغاء"
        description="علامة داخلية لا يراها الزبون"
        action={
          <span className="grid h-8 w-8 place-items-center rounded-md bg-paper-2 text-muted-foreground">
            <Tag className="h-4 w-4" strokeWidth={1.75} />
          </span>
        }
      />
      <div className="space-y-3 px-4 py-4 sm:px-5">
        {enabled ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-muted-foreground">العلامة الحالية</span>
              {tag ? <StatusChip label={tag.label} color={tag.color} /> : <span className="text-[12px] text-muted-foreground">بدون</span>}
            </div>
            {canWrite ? (
              <Select
                value={tag?.id ? String(statuses.find((row) => row.name === tag.label)?.id || NONE) : NONE}
                onValueChange={(value) => tagMutation.mutate(value === NONE ? "" : value)}
                disabled={tagMutation.isPending || statuses.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={statuses.length ? "اختر علامة" : "لا توجد حالات مخصصة"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>بدون علامة</SelectItem>
                  {statuses.map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {row.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </>
        ) : (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            علامات الحالة موقوفة. فعّلها من الإعدادات ← الحالات المخصصة.
          </p>
        )}

        {cancellation ? (
          <div className="rounded-md border border-border bg-paper-2/50 p-2.5">
            <p className="text-[11.5px] text-muted-foreground">سبب الإلغاء</p>
            <p className="text-[12.5px] font-medium text-foreground">{cancellation.label}</p>
            {cancellation.note ? <p className="text-[11px] text-muted-foreground">{cancellation.note}</p> : null}
          </div>
        ) : null}

        {canWrite && cancellable ? (
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
            onClick={() => setOpenCancel(true)}
          >
            <XCircle className="h-3.5 w-3.5" /> إلغاء الطلب بسبب
          </Button>
        ) : null}
      </div>

      <Dialog open={openCancel} onOpenChange={setOpenCancel}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>إلغاء الطلب وربط السبب</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-[12px]">سبب الإلغاء</Label>
              <Select value={reasonId} onValueChange={setReasonId}>
                <SelectTrigger>
                  <SelectValue placeholder={reasons.length ? "اختر سببًا" : "لا توجد أسباب — أضفها من الإعدادات"} />
                </SelectTrigger>
                <SelectContent>
                  {reasons.map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {row.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">ملاحظة (اختياري)</Label>
              <Textarea rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenCancel(false)}>رجوع</Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending || (!reasonId && note.trim().length < 2)}
              onClick={() => cancelMutation.mutate()}
            >
              {cancelMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تأكيد الإلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}