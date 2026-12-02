import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, ExternalLink, FileText, Receipt, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminReviewPayment } from "@/lib/admin-fns";
import { formatDate, formatMoney } from "@/lib/constants";
import { AdminEmpty, AdminPageHeader, Chip, ConfirmDialog, Panel, Segmented, TableSkeleton } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";

export const Route = createFileRoute("/_authed/admin/payments")({
  component: AdminPaymentsPage,
});

const STATUS_META = {
  pending: { label: "قيد المراجعة", tone: "amber" },
  approved: { label: "مقبولة", tone: "emerald" },
  rejected: { label: "مرفوضة", tone: "danger" },
};

const METHOD_LABELS = {
  ccp: "CCP",
  baridimob: "BaridiMob",
  cash: "نقداً",
  transfer: "تحويل بنكي",
  manual: "تحويل / CCP",
  cib: "بطاقة CIB",
  edahabia: "بطاقة الذهبية",
};

const KIND_LABELS = { new: "اشتراك جديد", renewal: "تجديد", upgrade: "ترقية خطة" };

const isImage = (url) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(String(url).split("?")[0]);

function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const reviewPayment = useServerFn(adminReviewPayment);
  const [filter, setFilter] = useState("pending");
  const [selectedId, setSelectedId] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [decision, setDecision] = useState(null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 1279px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: async () => (await base44.entities.PaymentRecord.list({ sort: "-created_date", limit: 200 })).items ?? [],
  });

  const counts = useMemo(
    () => ({
      pending: payments.filter((payment) => payment.status === "pending").length,
      approved: payments.filter((payment) => payment.status === "approved").length,
      rejected: payments.filter((payment) => payment.status === "rejected").length,
    }),
    [payments],
  );

  const visible = useMemo(
    () => (filter === "all" ? payments : payments.filter((payment) => payment.status === filter)),
    [payments, filter],
  );

  const selected = payments.find((payment) => payment.id === selectedId) || null;

  useEffect(() => {
    const first = visible[0];
    if (!first) {
      setSelectedId("");
      return;
    }
    if (!visible.some((payment) => payment.id === selectedId)) setSelectedId(first.id);
  }, [visible, selectedId]);

  useEffect(() => {
    let alive = true;
    setProofUrl("");
    if (!selected?.proof_url) return undefined;
    if (/^https?:\/\//.test(selected.proof_url)) {
      setProofUrl(selected.proof_url);
      return undefined;
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: selected.proof_url })
      .then(({ signed_url }) => {
        if (alive) setProofUrl(signed_url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [selected?.proof_url]);

  const openDecision = (payment, approve) => {
    setNote("");
    setDecision({ payment, approve });
  };

  const confirmDecision = async () => {
    if (!decision) return;
    setPending(true);
    try {
      await reviewPayment({
        data: { payment_id: decision.payment.id, approve: decision.approve, note: note.trim() || undefined },
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
      toast.success(decision.approve ? "تم تأكيد الدفع وتفعيل الباقة" : "تم رفض الدفع وإبلاغ البائع");
      setDecision(null);
      setMobileOpen(false);
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ العملية");
    } finally {
      setPending(false);
    }
  };

  const reviewBody = (payment) => (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <p className="font-display text-[15px] font-semibold text-foreground">{payment.store_name || "متجر"}</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">إثبات دفع يدوي — {payment.plan_name}</p>
      </div>

      <div className="min-h-[220px] flex-1 bg-muted/30 p-3">
        {payment.proof_url ? (
          proofUrl ? (
            isImage(payment.proof_url) ? (
              <Image
                src={proofUrl}
                alt="إثبات الدفع"
                fittingType="fit"
                className="mx-auto max-h-[380px] w-full rounded-lg border border-border bg-card object-contain"
              />
            ) : (
              <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card text-center">
                <FileText className="h-7 w-7 text-muted-foreground" />
                <p className="text-[12.5px] text-muted-foreground">إثبات بصيغة PDF</p>
                <a href={proofUrl} target="_blank" rel="noreferrer" className="text-[12px] font-semibold text-primary hover:underline">
                  فتح الملف
                </a>
              </div>
            )
          ) : (
            <div className="h-[220px] animate-pulse rounded-lg bg-muted" />
          )
        ) : (
          <div className="flex h-[220px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-center">
            <Receipt className="h-6 w-6 text-muted-foreground" />
            <p className="text-[12px] text-muted-foreground">لا يوجد إثبات مرفوع</p>
          </div>
        )}
      </div>

      <dl className="divide-y divide-border px-4 text-[12.5px]">
        {[
          ["المتجر", payment.store_name || "—"],
          ["الباقة", payment.plan_name || "—"],
          ["نوع العملية", KIND_LABELS[payment.change_kind] || KIND_LABELS.new],
          ["المدة", payment.period_months ? `${payment.period_months} شهراً` : "فرق تناسبي"],
          ["المبلغ", formatMoney(payment.amount)],
          ["طريقة الدفع", METHOD_LABELS[payment.method] || payment.method || "—"],
          ["رقم العملية", payment.reference || "—"],
          ["الفاتورة", payment.invoice_number || "تُصدر عند القبول"],
          ["التاريخ", formatDate(payment.created_date)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="num font-semibold text-foreground">{value}</dd>
          </div>
        ))}
        {payment.review_note ? (
          <div className="py-2">
            <dt className="text-muted-foreground">ملاحظة المراجعة</dt>
            <dd className="mt-1 text-foreground">{payment.review_note}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-auto border-t border-border p-3">
        {payment.status === "pending" ? (
          <div className="flex flex-col gap-2">
            <Button className="gap-2" onClick={() => openDecision(payment, true)}>
              <Check className="h-4 w-4" /> قبول وتفعيل الباقة
            </Button>
            <Button variant="outline" className="gap-2 text-destructive" onClick={() => openDecision(payment, false)}>
              <X className="h-4 w-4" /> رفض الدفع
            </Button>
            {payment.proof_url && proofUrl ? (
              <a
                href={proofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="h-3 w-3" /> فتح الإثبات في نافذة جديدة
              </a>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 py-1.5">
            <Chip tone={STATUS_META[payment.status]?.tone}>{STATUS_META[payment.status]?.label}</Chip>
            <span className="text-[11.5px] text-muted-foreground">تمت المراجعة</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <AdminPageHeader
        title="المدفوعات"
        description="راجع إثباتات الدفع اليدوية وفعّل الاشتراكات."
        badge={counts.pending ? <Chip tone="amber">{counts.pending} بانتظار المراجعة</Chip> : null}
      />

      <div className="mb-3">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "pending", label: "قيد المراجعة", count: counts.pending },
            { value: "approved", label: "مقبولة", count: counts.approved },
            { value: "rejected", label: "مرفوضة", count: counts.rejected },
            { value: "all", label: "الكل", count: payments.length },
          ]}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Panel className="overflow-hidden xl:col-span-3">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : visible.length === 0 ? (
            <AdminEmpty icon={Receipt} title="لا مدفوعات في هذا التصنيف" description="ستظهر هنا إثباتات الدفع التي يرسلها البائعون." />
          ) : (
            <div className="divide-y divide-border">
              {visible.map((payment) => {
                const active = payment.id === selectedId;
                return (
                  <button
                    key={payment.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(payment.id);
                      if (compact) setMobileOpen(true);
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-right transition-colors ${
                      active ? "bg-primary/[0.06]" : "hover:bg-muted/40"
                    }`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-[12px] font-bold text-muted-foreground">
                      {(payment.store_name || "?").slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-foreground">{payment.store_name || "—"}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {payment.plan_name} · {METHOD_LABELS[payment.method] || payment.method || "—"} · {formatDate(payment.created_date)}
                      </p>
                    </div>
                    <span className="num hidden text-[13.5px] font-semibold text-foreground sm:block">{formatMoney(payment.amount)}</span>
                    <Chip tone={STATUS_META[payment.status]?.tone}>{STATUS_META[payment.status]?.label}</Chip>
                  </button>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel className="sticky top-20 hidden h-fit overflow-hidden xl:col-span-2 xl:block">
          {selected ? reviewBody(selected) : <AdminEmpty icon={Receipt} title="اختر دفعة" description="اختر دفعة من القائمة لمراجعة إثباتها." />}
        </Panel>
      </div>

      <Dialog open={compact && mobileOpen && !!selected} onOpenChange={setMobileOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>مراجعة الدفع</DialogTitle>
          </DialogHeader>
          {selected ? reviewBody(selected) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!decision}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={decision?.approve ? "تأكيد الدفع وتفعيل الباقة" : "رفض إثبات الدفع"}
        description={
          decision
            ? decision.approve
              ? `سيتم تفعيل باقة «${decision.payment.plan_name}» لمتجر «${decision.payment.store_name}»${decision.payment.change_kind === "upgrade" ? " كترقية فورية دون تغيير تاريخ الانتهاء" : decision.payment.period_months ? ` لمدة ${decision.payment.period_months} شهراً` : " لمدة شهر واحد"}، وتصدر الفاتورة تلقائياً.`
              : `سيُرفض إثبات دفع «${decision.payment.store_name}» ويُبلَّغ البائع بإعادة الإرسال.`
            : ""
        }
        confirmLabel={decision?.approve ? "قبول وتفعيل" : "رفض الدفع"}
        tone={decision?.approve ? "primary" : "danger"}
        pending={pending}
        onConfirm={confirmDecision}
        note={note}
        onNoteChange={setNote}
        notePlaceholder={decision?.approve ? "ملاحظة داخلية اختيارية…" : "سبب الرفض (يظهر للبائع)…"}
      />
    </div>
  );
}