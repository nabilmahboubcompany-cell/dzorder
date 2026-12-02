import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarClock, Loader2, RefreshCw, XCircle } from "lucide-react";
import { cancelSubscription, resumeSubscription, schedulePlanChange } from "@/lib/payments-fns";
import { formatDate } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Renewal controls: cancel the automatic renewal (access stays until the end of
// the paid period), undo it, or drop a scheduled downgrade.
export default function SubscriptionActions({ subscription, onChanged, onRenew }) {
  const cancel = useServerFn(cancelSubscription);
  const resume = useServerFn(resumeSubscription);
  const schedule = useServerFn(schedulePlanChange);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  if (!subscription) return null;
  const active = subscription.status === "active";
  const scheduledDowngrade = subscription.requested_plan_id;

  const run = async (action, message) => {
    setPending(true);
    try {
      await action();
      toast.success(message);
      onChanged?.();
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ العملية");
    } finally {
      setPending(false);
      setConfirming(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {active ? (
        <>
          <Button size="sm" variant="outline" className="gap-1.5 rounded-md" onClick={onRenew}>
            <RefreshCw className="h-3.5 w-3.5" /> تجديد الآن
          </Button>
          {subscription.cancel_at_period_end ? (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 rounded-md text-primary"
              disabled={pending}
              onClick={() => run(() => resume({ data: {} }), "تم استئناف التجديد التلقائي")}
            >
              <CalendarClock className="h-3.5 w-3.5" /> استئناف التجديد
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 rounded-md text-destructive"
              disabled={pending}
              onClick={() => setConfirming(true)}
            >
              <XCircle className="h-3.5 w-3.5" /> إلغاء التجديد
            </Button>
          )}
          {scheduledDowngrade ? (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 rounded-md"
              disabled={pending}
              onClick={() => run(() => schedule({ data: { plan_id: null } }), "تم إلغاء التخفيض المجدول")}
            >
              إلغاء تخفيض «{subscription.requested_plan_name}»
            </Button>
          ) : null}
        </>
      ) : (
        <Button size="sm" className="gap-1.5 rounded-md" onClick={onRenew}>
          <RefreshCw className="h-3.5 w-3.5" /> إعادة التفعيل
        </Button>
      )}

      {pending ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>إلغاء التجديد التلقائي</DialogTitle>
            <DialogDescription>
              يبقى اشتراكك فعالاً حتى {formatDate(subscription.current_period_end)}، ثم يتوقف التجديد ولا يُخصم أي مبلغ.
              يمكنك الاستئناف في أي وقت قبل هذا التاريخ.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              رجوع
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => cancel({ data: {} }), "تم إلغاء التجديد التلقائي")}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} تأكيد الإلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}