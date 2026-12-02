import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Download, Loader2, Printer } from "lucide-react";
import { getInvoice } from "@/lib/payments-fns";
import { formatDate, formatMoney } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/dashboard/ui";

export const Route = createFileRoute("/_authed/_app/invoice/$paymentId")({
  ssr: false,
  head: () => ({ meta: [{ title: "فاتورة الاشتراك — DzOrder" }] }),
  component: InvoicePage,
});

const METHOD_LABELS = { manual: "تحويل يدوي / CCP", cib: "بطاقة CIB", edahabia: "بطاقة الذهبية" };
const KIND_LABELS = { new: "اشتراك جديد", renewal: "تجديد", upgrade: "ترقية خطة" };

function InvoicePage() {
  const { paymentId } = Route.useParams();
  const fetchInvoice = useServerFn(getInvoice);
  const sheet = useRef(null);
  const [saving, setSaving] = useState(false);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoice", paymentId],
    queryFn: () => fetchInvoice({ data: { payment_id: paymentId } }),
  });

  const downloadPdf = async () => {
    if (!sheet.current || !invoice) return;
    setSaving(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
      const canvas = await html2canvas(sheet.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const width = pdf.internal.pageSize.getWidth();
      const height = (canvas.height * width) / canvas.width;
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, width, height);
      pdf.save(`${invoice.invoice_number || "invoice"}.pdf`);
    } catch {
      toast.error("تعذر إنشاء ملف PDF، جرّب الطباعة ثم الحفظ كـ PDF");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return <div className="shimmer mx-auto mt-8 h-[520px] max-w-3xl rounded-lg" />;
  }

  if (!invoice) {
    return (
      <Panel className="mt-8 p-8 text-center">
        <p className="text-[14px] font-semibold text-foreground">الفاتورة غير متاحة</p>
        <p className="mt-1 text-[12px] text-muted-foreground">تصدر الفاتورة بعد تأكيد الدفع فقط.</p>
        <Button className="mt-4" variant="outline" asChild>
          <Link to="/billing">رجوع للاشتراك</Link>
        </Button>
      </Panel>
    );
  }

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to="/billing" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
          <ArrowRight className="h-3.5 w-3.5" /> رجوع للاشتراك
        </Link>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5 rounded-md" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> طباعة
          </Button>
          <Button size="sm" className="gap-1.5 rounded-md" onClick={downloadPdf} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} تحميل PDF
          </Button>
        </div>
      </div>

      <div ref={sheet} className="print-area mx-auto max-w-3xl rounded-lg border border-border bg-white p-8 text-[#0c1511]">
        <div className="flex items-start justify-between gap-6 border-b border-[#e3eae5] pb-5">
          <div>
            <p className="font-display text-[22px] font-bold">{invoice.brand}</p>
            <p className="mt-1 text-[11px] text-[#4e5c55]">منصة إدارة التجارة الإلكترونية</p>
            {invoice.support_email ? <p className="text-[11px] text-[#4e5c55]">{invoice.support_email}</p> : null}
            {invoice.support_phone ? <p className="text-[11px] text-[#4e5c55]">{invoice.support_phone}</p> : null}
          </div>
          <div className="text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4e5c55]">فاتورة اشتراك</p>
            <p className="num mt-1 font-display text-[18px] font-bold">{invoice.invoice_number || "—"}</p>
            <p className="mt-1 text-[11px] text-[#4e5c55]">التاريخ: {formatDate(invoice.reviewed_at || invoice.created_date)}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4e5c55]">إلى</p>
            <p className="mt-1 text-[13px] font-semibold">{invoice.store_name}</p>
            {invoice.payer_name ? <p className="text-[11.5px] text-[#4e5c55]">{invoice.payer_name}</p> : null}
            {invoice.seller_email ? <p className="text-[11.5px] text-[#4e5c55]">{invoice.seller_email}</p> : null}
          </div>
          <div className="sm:text-left">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4e5c55]">طريقة الدفع</p>
            <p className="mt-1 text-[12.5px]">{METHOD_LABELS[invoice.method] || invoice.method}</p>
            {invoice.reference ? <p className="text-[11px] text-[#4e5c55]">مرجع العملية: {invoice.reference}</p> : null}
          </div>
        </div>

        <table className="mt-6 w-full text-[12px]">
          <thead>
            <tr className="border-b border-[#e3eae5] text-[10.5px] uppercase tracking-wide text-[#4e5c55]">
              <th className="py-2 text-start font-semibold">البيان</th>
              <th className="py-2 text-start font-semibold">المدة</th>
              <th className="py-2 text-start font-semibold">الفترة</th>
              <th className="py-2 text-end font-semibold">المبلغ</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#e3eae5]">
              <td className="py-3">
                <p className="font-semibold">خطة {invoice.plan_name}</p>
                <p className="text-[11px] text-[#4e5c55]">{KIND_LABELS[invoice.change_kind] || "اشتراك"}</p>
              </td>
              <td className="py-3">{invoice.period_months ? `${invoice.period_months} شهراً` : "فرق تناسبي"}</td>
              <td className="py-3 text-[11px] text-[#4e5c55]">
                {invoice.period_start ? formatDate(invoice.period_start) : "—"} ← {invoice.period_end ? formatDate(invoice.period_end) : "—"}
              </td>
              <td className="num py-3 text-end font-semibold">{formatMoney(invoice.amount)} دج</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-full max-w-[240px]">
            <div className="flex items-center justify-between border-t border-[#e3eae5] py-2 text-[13px] font-bold">
              <span>الإجمالي المدفوع</span>
              <span className="num">{formatMoney(invoice.amount)} دج</span>
            </div>
            <p className="mt-2 text-[10.5px] leading-5 text-[#4e5c55]">
              فاتورة صادرة إلكترونياً عن اشتراك مدفوع في {invoice.brand}. لا تحتوي على أي بيانات بطاقة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}