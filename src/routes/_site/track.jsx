import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, Check, Loader2, Package, PackageSearch, Phone, Search, Truck } from "lucide-react";
import { trackOrder } from "@/lib/public-fns";
import { formatDateTime, formatMoney, statusMeta } from "@/lib/constants";
import { StatusBadge } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/track")({
  head: () => ({
    meta: [
      { title: "تتبع طلبك — DzOrder" },
      { name: "description", content: "أدخل رقم طلبك وآخر 4 أرقام من هاتفك لمعرفة حالة الطلب." },
    ],
  }),
  component: TrackPage,
});

const STEPS = [
  { key: "new", label: "تم الاستلام" },
  { key: "confirmed", label: "مؤكد" },
  { key: "shipped", label: "في الطريق" },
  { key: "delivered", label: "تم التسليم" },
];

const STEP_INDEX = {
  new: 0,
  pending: 0,
  confirmed: 1,
  preparing: 1,
  shipped: 2,
  in_transit: 2,
  delivered: 3,
};

const STOPPED = ["cancelled", "refused", "returned"];

function TrackPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [last4, setLast4] = useState("");
  const [result, setResult] = useState(null);

  const mutation = useMutation({
    mutationFn: (payload) => trackOrder({ data: payload }),
    onSuccess: (data) => setResult(data),
  });

  const submit = (event) => {
    event.preventDefault();
    setResult(null);
    mutation.mutate({ order_number: orderNumber, phone_last4: last4 });
  };

  const activeStep = result?.found ? STEP_INDEX[result.status] ?? 0 : 0;
  const stopped = result?.found && STOPPED.includes(result.status);

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <PackageSearch className="h-6 w-6" strokeWidth={1.75} />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-foreground">تتبع طلبك</h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
          أدخل رقم الطلب وآخر 4 أرقام من هاتفك لمعرفة مكان طردك.
        </p>
      </div>

      <form onSubmit={submit} className="mt-6 rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label className="text-[12px]">رقم الطلب</Label>
            <Input dir="ltr" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="DZ261119-1234" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">آخر 4 أرقام من الهاتف</Label>
            <Input
              dir="ltr"
              inputMode="numeric"
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="0000"
            />
          </div>
          <Button
            type="submit"
            className="h-9 gap-2 rounded-md bg-primary px-5 text-[12.5px] font-semibold text-primary-foreground hover:bg-brand-600"
            disabled={mutation.isPending || last4.length !== 4}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} بحث
          </Button>
        </div>
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          رقم الطلب موجود في رسالة التأكيد التي وصلتك بعد الطلب.
        </p>
      </form>

      {result && !result.found ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/[0.06] p-3.5 text-[12.5px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          لم نجد طلباً بهذه المعلومات. تحقق من رقم الطلب وآخر 4 أرقام من هاتفك.
        </div>
      ) : null}

      {result?.found ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-lg border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
              <div>
                <p className="num font-display text-lg font-bold text-foreground" dir="ltr">
                  {result.order_number}
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {result.store_name}
                  {result.created_date ? ` · ${formatDateTime(result.created_date)}` : ""}
                </p>
              </div>
              <StatusBadge status={result.status} />
            </div>

            {/* Progress */}
            {stopped ? (
              <p className="mx-4 mt-4 rounded-md bg-destructive/[0.07] px-3 py-2.5 text-[12px] font-medium text-destructive sm:mx-5">
                {statusMeta(result.status).label} — تواصل مع البائع إن كان لديك استفسار.
              </p>
            ) : (
              <div className="relative px-4 pb-1 pt-5 sm:px-6">
                <div className="absolute inset-x-8 top-[34px] h-0.5 bg-border" />
                <div
                  className="absolute start-8 top-[34px] h-0.5 bg-primary transition-all"
                  style={{ width: `calc((100% - 4rem) * ${activeStep / (STEPS.length - 1)})` }}
                />
                <ol className="relative grid grid-cols-4">
                  {STEPS.map((step, index) => {
                    const done = index <= activeStep;
                    return (
                      <li key={step.key} className="flex flex-col items-center gap-1.5">
                        <span
                          className={cn(
                            "grid h-6 w-6 place-items-center rounded-full border-2 text-[10px] font-bold",
                            done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                          )}
                        >
                          {index < activeStep ? <Check className="h-3 w-3" strokeWidth={3} /> : index + 1}
                        </span>
                        <span
                          className={cn(
                            "text-center text-[10.5px] font-medium leading-tight",
                            done ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {step.label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-border px-4 py-3.5 text-[12px] sm:grid-cols-4 sm:px-5">
              <div>
                <p className="text-[11px] text-muted-foreground">الإجمالي</p>
                <p className="num mt-0.5 font-semibold text-foreground">{formatMoney(result.total)}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">الولاية</p>
                <p className="mt-0.5 font-semibold text-foreground">{result.wilaya_name || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">القطع</p>
                <p className="num mt-0.5 font-semibold text-foreground">{result.items_count}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">التوصيل</p>
                <p className="mt-0.5 truncate font-semibold text-foreground">{result.delivery_company_name || "—"}</p>
              </div>
            </div>

            {result.tracking_number || result.office_name || result.tracking_url ? (
              <div className="mx-4 mb-4 space-y-1.5 rounded-md border border-border bg-paper-2 px-3 py-2 text-[11.5px] text-muted-foreground sm:mx-5">
                {result.tracking_number ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Truck className="h-3.5 w-3.5 shrink-0" />
                    رقم التتبع لدى شركة التوصيل:
                    <span className="num font-semibold text-foreground" dir="ltr">
                      {result.tracking_number}
                    </span>
                  </div>
                ) : null}
                {result.office_name ? (
                  <div className="flex items-center gap-2">
                    <Package className="h-3.5 w-3.5 shrink-0" />
                    مكتب الاستلام:
                    <span className="font-semibold text-foreground">{result.office_name}</span>
                  </div>
                ) : null}
                {result.delivery_company_phone ? (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    هاتف شركة التوصيل:
                    <a href={`tel:${result.delivery_company_phone}`} className="font-semibold text-foreground" dir="ltr">
                      {result.delivery_company_phone}
                    </a>
                  </div>
                ) : null}
                {result.tracking_url ? (
                  <a
                    href={result.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    تتبع الطرد على موقع الشركة
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          {result.items?.length ? (
            <div className="rounded-lg border border-border bg-card">
              <p className="border-b border-border px-4 py-3 text-[12.5px] font-semibold text-foreground sm:px-5">
                محتوى الطلب
              </p>
              <div className="divide-y divide-border">
                {result.items.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px] sm:px-5">
                    <span className="flex min-w-0 items-center gap-2 text-foreground">
                      <Package className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="num shrink-0 text-muted-foreground">× {item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {result.timeline?.length ? (
            <div className="rounded-lg border border-border bg-card">
              <p className="border-b border-border px-4 py-3 text-[12.5px] font-semibold text-foreground sm:px-5">
                مسار الطلب
              </p>
              <ol className="space-y-3 px-4 py-4 sm:px-5">
                {result.timeline.map((entry, index) => (
                  <li key={`${entry.status}-${index}`} className="relative flex gap-3">
                    <span className="relative mt-1 flex flex-col items-center">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          index === result.timeline.length - 1 ? "bg-primary" : "bg-border",
                        )}
                      />
                      {index < result.timeline.length - 1 ? (
                        <span className="mt-1 h-full w-px flex-1 bg-border" aria-hidden="true" />
                      ) : null}
                    </span>
                    <div className="pb-0.5">
                      <p className="text-[12px] font-semibold text-foreground">{statusMeta(entry.status).label}</p>
                      <p className="text-[10.5px] text-muted-foreground">{formatDateTime(entry.date)}</p>
                      {entry.note ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{entry.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {result.store_phone ? (
              <a
                href={`tel:${result.store_phone}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-[12px] font-medium text-foreground hover:bg-paper-2"
                dir="ltr"
              >
                <Phone className="h-3.5 w-3.5" /> {result.store_phone}
              </a>
            ) : null}
            <Link
              to="/"
              className="inline-flex h-9 items-center rounded-md px-3.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}