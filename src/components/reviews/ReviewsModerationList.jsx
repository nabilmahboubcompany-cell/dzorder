import { useState } from "react";
import { Check, EyeOff, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { Panel } from "@/components/dashboard/ui";
import RejectReviewDialog from "./RejectReviewDialog";
import { cn } from "@/lib/utils";

const STATUS_META = {
  pending: { label: "بانتظار المراجعة", className: "chip-warning" },
  published: { label: "منشور", className: "chip-success" },
  rejected: { label: "مرفوض", className: "chip-danger" },
};

export default function ReviewsModerationList({ reviews = [], onStatus, onDelete, busy = false }) {
  const [rejecting, setRejecting] = useState(null);

  if (!reviews.length) return null;

  return (
    <>
      <Panel>
        <div className="divide-y divide-border">
          {reviews.map((review) => {
            const meta = STATUS_META[review.status] || STATUS_META.pending;
            return (
              <div key={review.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold text-foreground">{review.product_name}</p>
                      <span className={cn("rounded-full px-2 py-[2px] text-[10px] font-semibold", meta.className)}>
                        {meta.label}
                      </span>
                      {review.verified ? (
                        <span className="rounded-full bg-black/[0.06] px-2 py-[2px] text-[10px] font-semibold text-muted-foreground">
                          شراء موثّق
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {review.customer_name} · <span className="num">{review.phone}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className="h-3.5 w-3.5"
                        style={{ color: star <= review.rating ? "#f59e0b" : "#d4d4d8" }}
                        fill={star <= review.rating ? "#f59e0b" : "none"}
                      />
                    ))}
                  </div>
                </div>

                {review.comment ? (
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{review.comment}</p>
                ) : null}

                {review.status === "rejected" && review.rejection_reason ? (
                  <p className="mt-1.5 rounded-md bg-destructive/5 px-2 py-1 text-[11px] text-destructive">
                    سبب الرفض: {review.rejection_reason}
                  </p>
                ) : null}

                {review.images?.length ? (
                  <div className="mt-2 flex gap-2">
                    {review.images.map((url) => (
                      <div key={url} className="h-16 w-16 overflow-hidden rounded-md border border-border">
                        <Image src={url} alt="" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {review.status !== "published" ? (
                    <Button
                      size="sm"
                      className="h-8 gap-1.5 rounded-md bg-primary text-[12px] font-semibold text-primary-foreground hover:bg-brand-600"
                      disabled={busy}
                      onClick={() => onStatus?.({ id: review.id, status: "published" })}
                    >
                      <Check className="h-3.5 w-3.5" /> نشر
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 rounded-md border-border text-[12px] hover:bg-paper-2"
                      disabled={busy}
                      onClick={() => onStatus?.({ id: review.id, status: "pending" })}
                    >
                      <EyeOff className="h-3.5 w-3.5" /> إخفاء
                    </Button>
                  )}
                  {review.status !== "rejected" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 rounded-md border-border text-[12px] text-destructive hover:bg-destructive/10"
                      disabled={busy}
                      onClick={() => setRejecting(review)}
                    >
                      <X className="h-3.5 w-3.5" /> رفض
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 rounded-md text-[12px] text-destructive hover:bg-destructive/10"
                    disabled={busy}
                    onClick={() => onDelete?.(review.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> حذف
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <RejectReviewDialog
        open={Boolean(rejecting)}
        onOpenChange={(value) => !value && setRejecting(null)}
        pending={busy}
        onConfirm={(reason) => {
          if (rejecting) onStatus?.({ id: rejecting.id, status: "rejected", reason });
          setRejecting(null);
        }}
      />
    </>
  );
}