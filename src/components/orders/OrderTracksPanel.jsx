import { ArrowLeftRight, CheckCircle2, Truck } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { confirmationMeta, deliveryMeta, formatDateTime } from "@/lib/constants";
import { CONFIRMATION_TRANSITIONS, DELIVERY_TRANSITIONS } from "@/lib/order-tracks";
import { cn } from "@/lib/utils";

function TrackRow({ label, icon: Icon, meta, options, busy, disabled, onPick, labelFor }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground">
          <Icon className="h-3.5 w-3.5" /> {label}
        </p>
        <span className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-semibold", meta.tone)}>{meta.label}</span>
      </div>
      {options.length && !disabled ? (
        <div className="flex flex-wrap gap-1.5">
          {options.map((option) => (
            <Button
              key={option}
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onPick(option)}
              className="h-7 px-2.5 text-[11.5px]"
            >
              {labelFor(option).label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          {disabled ? "صلاحية العرض فقط" : "لا انتقالات متاحة من هذه الحالة"}
        </p>
      )}
    </div>
  );
}

export default function OrderTracksPanel({ order, canWrite, busy, lastChange, onChange }) {
  const confirmation = order.confirmation_status || "pending_confirmation";
  const delivery = order.delivery_status || "not_shipped";

  return (
    <Panel>
      <PanelHeader
        title="مسارا الحالة"
        description="التأكيد والتوصيل مستقلان: تغيير أحدهما لا يمسّ الآخر"
        action={<ArrowLeftRight className="h-4 w-4 text-muted-foreground" />}
      />
      <div className="space-y-4 px-4 py-4 sm:px-5">
        <TrackRow
          label="التأكيد"
          icon={CheckCircle2}
          meta={confirmationMeta(confirmation)}
          options={CONFIRMATION_TRANSITIONS[confirmation] ?? []}
          busy={busy}
          disabled={!canWrite}
          labelFor={confirmationMeta}
          onPick={(value) => onChange("confirmation", value)}
        />
        <TrackRow
          label="التوصيل"
          icon={Truck}
          meta={deliveryMeta(delivery)}
          options={DELIVERY_TRANSITIONS[delivery] ?? []}
          busy={busy}
          disabled={!canWrite}
          labelFor={deliveryMeta}
          onPick={(value) => onChange("delivery", value)}
        />
        {lastChange ? (
          <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
            آخر تغيير حالة: {formatDateTime(lastChange)}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}