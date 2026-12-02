import { Truck } from "lucide-react";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const Row = ({ label, value, icon, tone, strong }) => (
  <div className={cn("flex items-center justify-between gap-3", tone || "text-[#6B645C]")}>
    <span className="inline-flex items-center gap-1.5">
      {icon}
      {label}
    </span>
    <span className={cn("num", strong ? "font-bold text-[#1E1B18]" : "font-medium")}>{value}</span>
  </div>
);

// The paper slip's footing: what is being bought, what it costs, what is owed.
export default function OrderSummary({
  image,
  name,
  variant,
  quantity,
  unitPrice,
  deliveryFee,
  freeDelivery,
  coupon,
  total,
  labels,
  quantityControl,
  extra,
}) {
  return (
    <div className="mt-6 rounded-[18px] bg-[#FBF9F6] p-5">
      <div className="flex items-center gap-3">
        {image ? (
          <img src={image} alt={name} loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#1E1B18]">{name}</p>
          {variant ? <p className="mt-0.5 text-[12px] text-[#6B645C]">{variant}</p> : null}
          {!quantityControl ? (
            <p className="mt-0.5 text-[12px] text-[#6B645C]">
              {labels.quantity} × {quantity}
            </p>
          ) : null}
        </div>
        {quantityControl}
      </div>

      <div className="mt-4 space-y-2 border-t border-[#E7E1D9] pt-4 text-[14px]">
        <Row label={labels.subtotal} value={formatMoney(unitPrice * quantity)} />
        {(extra || []).map((row) => (
          <Row key={row.label} label={row.label} value={row.value} />
        ))}
        <Row
          label={labels.delivery}
          icon={<Truck className="h-3.5 w-3.5" />}
          value={
            freeDelivery ? (
              <span className="rounded-md bg-[#E8F5EE] px-2 py-0.5 text-[12px] font-bold text-[#1E7B4F]">
                {labels.free}
              </span>
            ) : (
              formatMoney(deliveryFee)
            )
          }
        />
        {coupon ? (
          <Row label={`${labels.discount} (${coupon.code})`} value={`-${formatMoney(coupon.discount)}`} tone="text-[#1E7B4F]" />
        ) : null}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3 border-t border-[#E7E1D9] pt-3">
        <span className="text-[15px] font-bold text-[#1E1B18]">{labels.total}</span>
        <span className="num text-[24px] font-extrabold leading-none text-[#1E1B18]">{formatMoney(total)}</span>
      </div>
    </div>
  );
}