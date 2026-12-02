import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { submitOrderReview } from "@/lib/reviews-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

function Stars({ value, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`${star} نجوم`}
          className="transition-transform hover:scale-110"
        >
          <Star
            className="h-5 w-5"
            style={{ color: star <= value ? "hsl(var(--primary))" : "hsl(var(--border))" }}
            fill={star <= value ? "hsl(var(--primary))" : "none"}
          />
        </button>
      ))}
    </div>
  );
}

export default function ReviewRequestForm({ data, token }) {
  const submit = useServerFn(submitOrderReview);
  const [name, setName] = useState(data.order.customer_name || "");
  const [phone, setPhone] = useState(data.order.phone || "");
  const [done, setDone] = useState(false);
  const [rows, setRows] = useState(() =>
    Object.fromEntries(
      data.items.map((item) => [item.product_id, { rating: 5, comment: "", reviewed: item.reviewed }]),
    ),
  );

  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          token,
          customer_name: name,
          phone,
          reviews: Object.entries(rows)
            .filter(([, row]) => !row.reviewed)
            .map(([product_id, row]) => ({ product_id, rating: row.rating, comment: row.comment })),
        },
      }),
    onSuccess: () => setDone(true),
    onError: (error) => toast.error(error?.message || "تعذر إرسال التقييم"),
  });

  const update = (id, patch) => setRows((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  const pending = Object.values(rows).filter((row) => !row.reviewed).length;

  if (done) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" strokeWidth={1.6} />
        <h2 className="mt-3 font-display text-lg font-semibold text-foreground">شكراً لك</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          وصلنا تقييمك، وسيظهر في صفحة المنتج بعد مراجعة المتجر.
        </p>
      </div>
    );
  }

  const send = (event) => {
    event.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8) {
      toast.error("أدخل اسمك ورقم هاتفك");
      return;
    }
    if (!pending) {
      toast.error("قيّمت كل منتجات هذا الطلب بالفعل");
      return;
    }
    mutation.mutate();
  };

  return (
    <form onSubmit={send} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-[12px]">الاسم *</Label>
          <Input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[12px]">الهاتف *</Label>
          <Input
            dir="ltr"
            value={phone}
            maxLength={20}
            placeholder="0555000000"
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
      </div>

      {data.items.map((item) => {
        const row = rows[item.product_id];
        return (
          <div key={item.product_id} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-border bg-paper-2">
                {item.image_url ? <Image src={item.image_url} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground">{item.product_name}</p>
                {row.reviewed ? (
                  <p className="mt-0.5 text-[11.5px] text-primary">تم تقييم هذا المنتج</p>
                ) : (
                  <div className="mt-1.5">
                    <Stars value={row.rating} onChange={(rating) => update(item.product_id, { rating })} />
                  </div>
                )}
              </div>
            </div>
            {row.reviewed ? null : (
              <Textarea
                rows={2}
                maxLength={600}
                className="mt-3 text-[12.5px]"
                placeholder="ما رأيك في المنتج؟ (اختياري)"
                value={row.comment}
                onChange={(event) => update(item.product_id, { comment: event.target.value })}
              />
            )}
          </div>
        );
      })}

      <Button
        type="submit"
        disabled={mutation.isPending || !pending}
        className={cn("w-full py-2.5 text-sm font-semibold")}
      >
        {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        إرسال التقييم
      </Button>
    </form>
  );
}