import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { previewPlanChange, startSubscriptionPayment } from "@/lib/payments-fns";
import { submitPaymentProof } from "@/lib/seller-fns";
import { whatsappNumber } from "@/lib/subscription";
import { planQuote } from "@/lib/plans";
import { formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Two independent paths, chosen before anything else: electronic card payment
// (activated automatically by the gateway or its webhook) or a manual transfer
// that the administration reviews after the seller sends the proof.
export default function ActivationDialog({
  plan,
  billingInfo,
  storeName,
  billingCycle,
  months,
  oneTime = false,
  initialMode = null,
  onClose,
  onDone,
}) {
  const duration = oneTime ? 1 : months || (billingCycle === "yearly" ? 12 : 1);
  const [mode, setMode] = useState(null);
  const [method, setMethod] = useState("manual");
  const [reference, setReference] = useState("");
  const [proofUri, setProofUri] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const payOnline = useServerFn(startSubscriptionPayment);
  const previewChange = useServerFn(previewPlanChange);

  const { data: change } = useQuery({
    queryKey: ["plan-change", plan?.id, duration],
    enabled: !!plan?.id && !oneTime,
    queryFn: () => previewChange({ data: { plan_id: plan.id, months: duration } }),
  });

  const quote = planQuote(plan?.price_monthly ?? plan?.price ?? 0, duration);
  const isUpgrade = !oneTime && change?.kind === "upgrade";
  const amount = isUpgrade ? change.amount : quote.total;
  const amountLabel = useMemo(() => `${formatMoney(amount)} دج`, [amount]);

  useEffect(() => {
    setMode(initialMode);
    setMethod("manual");
    setReference("");
    setProofUri("");
    setOnlineError("");
    setSubmitted(false);
  }, [plan?.id, initialMode]);

  const uploadProof = async (file) => {
    setUploading(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setProofUri(file_uri);
      toast.success("تم رفع إثبات الدفع");
    } catch (error) {
      toast.error(error?.message || "تعذر رفع الملف، حاول مرة أخرى");
    } finally {
      setUploading(false);
    }
  };

  const payWithCard = async () => {
    if (!plan) return;
    setOnlineLoading(true);
    setOnlineError("");
    try {
      const { payment_url } = await payOnline({
        data: {
          plan_id: plan.id,
          months: duration,
          billing_cycle: duration === 12 ? "yearly" : "monthly",
          origin: window.location.origin,
        },
      });
      window.location.href = payment_url;
    } catch (error) {
      const message = error?.message || "تعذر بدء الدفع الإلكتروني، حاول مرة أخرى";
      setOnlineError(message);
      setOnlineLoading(false);
    }
  };

  const submit = async () => {
    if (!plan) return;
    if (!proofUri && !reference.trim()) {
      toast.error("أرفق إثبات التحويل أو اكتب رقم العملية");
      return;
    }
    setSubmitting(true);
    try {
      await submitPaymentProof({
        data: {
          plan_id: plan.id,
          months: duration,
          billing_cycle: duration === 12 ? "yearly" : "monthly",
          method,
          reference: reference.trim() || null,
          proof_url: proofUri || null,
        },
      });
      setSubmitted(true);
      onDone?.();
    } catch (error) {
      toast.error(error?.message || "تعذر إرسال الطلب");
    } finally {
      setSubmitting(false);
    }
  };

  const accountDetails = (billingInfo?.manual_account || "").trim();
  const waNumber = whatsappNumber(billingInfo?.whatsapp);
  const waMessage = encodeURIComponent(
    [
      `مرحباً، أريد تفعيل اشتراك ${billingInfo?.brand || "DzOrder"}.`,
      `الخطة: ${plan?.name || ""}${isUpgrade && change?.current_plan_name ? ` (ترقية من ${change.current_plan_name})` : ""}`,
      oneTime
        ? "المدة: مدى الحياة"
        : `المدة: ${duration === 12 ? "12 شهراً" : duration === 6 ? "6 أشهر" : duration === 3 ? "3 أشهر" : "شهر واحد"}`,
      `المبلغ: ${amountLabel}${isUpgrade ? ` (فرق الترقية التناسبي)` : ""}`,
      storeName ? `المتجر: ${storeName}` : "",
      accountDetails ? `معطيات الحساب:\n${accountDetails}` : "",
      "أرفقت إثبات التحويل في المنصة.",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  const waLink = waNumber ? `https://wa.me/${waNumber}?text=${waMessage}` : "";
  const onlineAvailable = !!billingInfo?.online_enabled;

  const title = submitted
    ? "طلبك في انتظار التحقق"
    : mode === "manual"
      ? "الدفع اليدوي"
      : mode === "online"
        ? "الدفع الإلكتروني"
        : `تفعيل خطة ${plan?.name || ""}`;

  return (
    <Dialog open={!!plan} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {isUpgrade ? (
              <>
                فرق الترقية التناسبي: <span className="num font-semibold text-foreground">{amountLabel}</span> عن{" "}
                {change?.remaining_days} يوماً متبقية من خطتك الحالية، ويحتفظ اشتراكك بتاريخ انتهائه.
              </>
            ) : (
              <>
                المبلغ: <span className="num font-semibold text-foreground">{amountLabel}</span>{" "}
                {oneTime ? "دفعة واحدة — اشتراك مدى الحياة بلا تجديد" : `لمدة ${quote.label}`}
                {!oneTime && quote.discount > 0 ? ` (خصم ${quote.discount}% — توفير ${formatMoney(quote.savings)} دج)` : ""}.
                {mode ? "" : " اختر طريقة الدفع أولاً."}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <Clock className="h-4 w-4" /> بانتظار التحقق من الدفع
              </p>
              <p className="mt-1 text-xs leading-6 text-amber-800">
                استلمنا طلبك لخطة «{plan?.name}» بمبلغ {amountLabel}. يتحقق فريق الإدارة من الإثبات ويفعّل اشتراكك، وتصلك
                رسالة تأكيد على بريدك. تبقى هذه العملية ظاهرة في سجل المدفوعات بحالة «بانتظار المراجعة».
              </p>
            </div>
            <Button variant="outline" className="w-full" onClick={onClose}>
              إغلاق
            </Button>
          </div>
        ) : null}

        {!submitted && !mode ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onlineAvailable && setMode("online")}
              disabled={!onlineAvailable}
              className="flex w-full items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-4 text-right transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <span>
                <span className="block text-sm font-semibold text-navy-900">بطاقة CIB أو الذهبية — SlickPay</span>
                <span className="mt-0.5 block text-xs leading-5 text-navy-500">
                  دفع فوري على صفحة البوابة، ويتفعّل اشتراكك تلقائياً بعد التأكيد.
                </span>
                {!onlineAvailable ? (
                  <span className="mt-1 block text-[11px] text-navy-400">غير متاح حالياً</span>
                ) : null}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode("manual")}
              className="flex w-full items-start gap-3 rounded-xl border border-navy-200 p-4 text-right transition-colors hover:bg-navy-50"
            >
              <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-navy-700" />
              <span>
                <span className="block text-sm font-semibold text-navy-900">تحويل يدوي / CCP / BaridiMob</span>
                <span className="mt-0.5 block text-xs leading-5 text-navy-500">
                  تحوّل المبلغ، ترسل الإثبات هنا، ونفعّل اشتراكك بعد التحقق.
                </span>
              </span>
            </button>
          </div>
        ) : null}

        {!submitted && mode === "online" ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
              <p className="text-sm font-semibold text-navy-900">بطاقة CIB أو الذهبية عبر بوابة SlickPay</p>
              <p className="mt-1 text-xs leading-5 text-navy-500">
                تُدخل بيانات بطاقتك على صفحة البوابة فقط، ولا تُخزَّن أي بيانات بطاقة داخل المنصة.
              </p>
              <Button className="mt-3 w-full gap-2 bg-brand-600 hover:bg-brand-700" onClick={payWithCard} disabled={onlineLoading}>
                {onlineLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {onlineError ? "إعادة المحاولة" : `الدفع الآن — ${amountLabel}`}
              </Button>
              {onlineError ? (
                <div className="mt-2 rounded-lg bg-red-50 px-3 py-2">
                  <p className="text-xs font-semibold text-red-700">لم يكتمل الدفع</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-red-700">{onlineError}</p>
                  <p className="mt-1 text-[11px] leading-5 text-red-700">
                    إن ألغيت العملية أو رفضت البطاقة، أعد المحاولة أو استخدم التحويل اليدوي.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-[11px] leading-5 text-navy-400">
                  بعد الدفع تعود تلقائياً إلى المنصة ويظهر تأكيد التفعيل والفاتورة.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setMode(null);
                setOnlineError("");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-500 hover:text-navy-800"
            >
              <ArrowRight className="h-3.5 w-3.5" /> رجوع لاختيار طريقة الدفع
            </button>
          </div>
        ) : null}

        {!submitted && mode === "manual" ? (
          <div className="space-y-3">
            {accountDetails ? (
              <div className="rounded-xl border border-border bg-paper-2 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold text-foreground">معطيات الحساب للتحويل</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(accountDetails);
                      toast.success("تم نسخ معطيات الحساب");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary"
                  >
                    <Copy className="h-3 w-3" /> نسخ
                  </button>
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap break-words font-body text-[12px] leading-6 text-foreground">
                  {accountDetails}
                </pre>
              </div>
            ) : null}

            {waLink ? (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-100"
              >
                <MessageCircle className="h-5 w-5 shrink-0" />
                <span>
                  أرسل التفاصيل على واتساب
                  <span className="block text-xs font-normal text-emerald-800">
                    الرسالة تحتوي الخطة والمدة والمبلغ{accountDetails ? " ومعطيات الحساب" : ""}.
                  </span>
                </span>
              </a>
            ) : null}

            <div className="space-y-1.5">
              <Label>طريقة التحويل</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">تحويل بريدي / CCP</SelectItem>
                  <SelectItem value="edahabia">بطاقة الذهبية</SelectItem>
                  <SelectItem value="cib">بطاقة CIB</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>رقم العملية / الوصل</Label>
              <Input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="مثال: 2026-889341" />
            </div>
            <div className="space-y-1.5">
              <Label>إثبات التحويل (صورة أو PDF)</Label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input px-3 py-2.5 text-xs text-muted-foreground">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : proofUri ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Upload className="h-4 w-4" />}
                {proofUri ? "تم رفع الملف — يمكنك تغييره" : "اختر صورة الإيصال"}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(event) => event.target.files?.[0] && uploadProof(event.target.files[0])}
                />
              </label>
              <p className="text-[11px] text-muted-foreground">يُخزَّن الملف بشكل خاص ولا يراه إلا فريق الإدارة.</p>
            </div>
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-500 hover:text-navy-800"
            >
              <ArrowRight className="h-3.5 w-3.5" /> رجوع لاختيار طريقة الدفع
            </button>
          </div>
        ) : null}

        {!submitted ? (
          <DialogFooter>
            {mode === "manual" ? (
              <>
                <Button variant="outline" onClick={onClose}>
                  إلغاء
                </Button>
                <Button className="bg-brand-600 hover:bg-brand-700" onClick={submit} disabled={submitting || uploading}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null} إرسال إثبات الدفع
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={onClose}>
                إغلاق
              </Button>
            )}
          </DialogFooter>
        ) : null}

        <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-muted-foreground">
          <ShieldCheck className="h-3 w-3" /> لا تُخزَّن بيانات البطاقة في المنصة.
        </p>
      </DialogContent>
    </Dialog>
  );
}