import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Loader2, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { validateCoupon } from "@/lib/coupons-fns";
import { formatMoney } from "@/lib/constants";
import { storeT } from "@/lib/storefront-i18n";
import { cn } from "@/lib/utils";
import { FIELD_BASE, FIELD_HEIGHT } from "@/components/shop/order/theme";

export default function CouponField({ storeSlug, subtotal, applied, onChange, t, items = [], phone = "" }) {
  const tr = t || storeT({});
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const validate = useServerFn(validateCoupon);

  const mutation = useMutation({
    mutationFn: () => validate({ data: { slug: storeSlug, code, subtotal, phone, items } }),
    onSuccess: (result) => {
      setError("");
      onChange(result);
      setCode("");
      toast.success(`تم تطبيق كود ${result.code}`);
    },
    onError: (err) => {
      setError(err?.message || "كود الخصم غير صحيح");
      toast.error(err?.message || "كود الخصم غير صحيح");
    },
  });

  if (applied) {
    return (
      <div className="flex min-h-[52px] items-center justify-between gap-2 rounded-[var(--of-radius,10px)] border-[1.5px] border-[#B7E6CB] bg-[#E8F5EE] px-4 py-2.5">
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-[#1E7B4F]">
          <BadgeCheck className="h-4 w-4 shrink-0" />
          <span className="truncate">
            <span className="font-mono font-bold tracking-wide">{applied.code}</span>
            <span className="mx-1.5 text-[#1E7B4F]/50">·</span>
            {tr("discount")} {formatMoney(applied.discount)}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium text-[#1E7B4F]/80 transition hover:bg-[#1E7B4F]/10 hover:text-[#1E7B4F]"
        >
          <X className="h-3.5 w-3.5" />
          {tr("remove")}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          dir="ltr"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            if (error) setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (code.trim().length >= 2) mutation.mutate();
            }
          }}
          placeholder={tr("coupon_placeholder")}
          maxLength={24}
          aria-label={tr("coupon_placeholder")}
          aria-invalid={!!error}
          className={cn(FIELD_BASE, FIELD_HEIGHT, "px-4 font-mono tracking-wide", error && "border-[#B3261E]")}
        />
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || code.trim().length < 2}
          className="inline-flex h-[52px] shrink-0 items-center gap-1.5 rounded-[var(--of-radius,10px)] border-[1.5px] border-[var(--of-accent,var(--shop-primary))] px-4 text-[13.5px] font-bold text-[var(--of-accent,var(--shop-primary))] transition hover:bg-[var(--of-accent-soft,#F1F5F2)] disabled:opacity-40"
        >
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Tag className="h-4 w-4" />}
          {tr("apply")}
        </button>
      </div>
      {error ? <p className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]">{error}</p> : null}
    </div>
  );
}