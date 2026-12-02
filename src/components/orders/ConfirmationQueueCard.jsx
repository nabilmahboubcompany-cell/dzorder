import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock3, Copy, MapPin, MessageCircle, Phone, PhoneCall, PhoneOff, Repeat, ShieldAlert, XCircle } from "lucide-react";
import { formatDateTime, formatMoney, paymentLabel, statusMeta } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import RejectOrderDialog from "@/components/orders/RejectOrderDialog";

const ageLabel = (iso) => {
  const hours = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600000));
  if (hours < 1) return "وصل الآن";
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${Math.round(hours / 24)} يوم`;
};

export default function ConfirmationQueueCard({ order, busy, onConfirm, onReject, onDefer, onNoAnswer }) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const phone = String(order.phone || "").replace(/\D/g, "").slice(-9);
  const waText = encodeURIComponent(
    `مرحباً ${order.customer_name}، بخصوص طلبكم ${order.order_number} بمبلغ ${formatMoney(order.total)}. نرجو تأكيد الطلب.`,
  );

  return (
    <Card className="border-navy-100 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/orders/$orderId"
              params={{ orderId: order.id }}
              className="num text-sm font-bold text-navy-900 hover:text-brand-700"
            >
              {order.order_number}
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-0.5 text-[11px] text-navy-500">
              <Clock3 className="h-3 w-3" /> {ageLabel(order.created_date)}
            </span>
            {order.status === "pending" ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                مؤجَّل للمتابعة
              </span>
            ) : null}
            {order.previous_orders > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                <Repeat className="h-3 w-3" /> {order.previous_orders} طلب سابق
              </span>
            ) : null}
            {order.call_attempts > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                <PhoneCall className="h-3 w-3" /> {order.call_attempts} محاولة
              </span>
            ) : null}
            {order.risk?.blocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                <ShieldAlert className="h-3 w-3" /> رقم محظور
              </span>
            ) : null}
            {order.risk?.duplicate ? (
              <Link
                to="/orders/$orderId"
                params={{ orderId: order.risk.duplicate.id }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
              >
                <Copy className="h-3 w-3" /> طلب مشابه {order.risk.duplicate.order_number}
              </Link>
            ) : null}
          </div>
          <p className="mt-1.5 text-base font-semibold text-navy-900">{order.customer_name}</p>
          <p className="num text-xs text-navy-500" dir="ltr">
            {order.phone}
            {order.secondary_phone ? ` / ${order.secondary_phone}` : ""}
          </p>
        </div>
        <div className="text-left">
          <p className="num text-base font-bold text-navy-900">{formatMoney(order.total)}</p>
          <p className="text-[11px] text-navy-400">{paymentLabel(order.payment_method)}</p>
        </div>
      </div>

      <div className="mt-2 flex items-start gap-1.5 text-xs text-navy-600">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-400" />
        <span>
          {order.wilaya_name || "—"}
          {order.municipality ? ` — ${order.municipality}` : ""}
          {order.address ? ` · ${order.address}` : ""}
        </span>
      </div>

      {order.items.length ? (
        <div className="mt-2 rounded-lg bg-navy-50/70 px-3 py-2 text-xs text-navy-700">
          {order.items.slice(0, 3).map((item, index) => (
            <div key={`${item.name}-${index}`} className="flex justify-between gap-2">
              <span>
                {item.name}
                {item.variant ? ` (${item.variant})` : ""}
              </span>
              <span className="num text-navy-500">×{item.quantity}</span>
            </div>
          ))}
          {order.items.length > 3 ? (
            <p className="mt-0.5 text-[11px] text-navy-400">+{order.items.length - 3} منتج آخر</p>
          ) : null}
        </div>
      ) : null}

      {order.notes ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">ملاحظة الزبون: {order.notes}</p>
      ) : null}

      {order.risk?.blocked ? (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          هذا الرقم محظور سابقاً{order.risk.blocked.reason ? `: ${order.risk.blocked.reason}` : ""} — راجع قبل التأكيد.
        </p>
      ) : null}
      {order.risk?.duplicate ? (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          طلب آخر بنفس الرقم يحتوي نفس المنتج ({order.risk.duplicate.order_number} —{" "}
          {statusMeta(order.risk.duplicate.status).label}). تأكد أن الزبون لم يكرر الإرسال.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          className="gap-1.5 bg-brand-600 hover:bg-brand-700"
          disabled={busy}
          onClick={() => onConfirm(order)}
        >
          <CheckCircle2 className="h-4 w-4" /> تأكيد الطلب
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
          disabled={busy}
          onClick={() => setRejectOpen(true)}
        >
          <XCircle className="h-4 w-4" /> رفض
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 border-navy-200 text-navy-600 hover:bg-navy-50"
          disabled={busy}
          onClick={() => onNoAnswer(order)}
        >
          <PhoneOff className="h-4 w-4" /> بلا جواب
        </Button>
        <a href={`tel:+213${phone}`} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-navy-600 hover:bg-navy-50">
          <Phone className="h-3.5 w-3.5" /> اتصال
        </a>
        <a
          href={`https://wa.me/213${phone}?text=${waText}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-brand-700 hover:bg-brand-50"
        >
          <MessageCircle className="h-3.5 w-3.5" /> واتساب
        </a>
        {order.status === "new" ? (
          <Button size="sm" variant="ghost" className="ms-auto text-xs text-navy-500" disabled={busy} onClick={() => onDefer(order)}>
            لاحقاً
          </Button>
        ) : null}
      </div>

      <RejectOrderDialog
        open={rejectOpen}
        orderNumber={order.order_number}
        busy={busy}
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) => {
          setRejectOpen(false);
          onReject(order, reason);
        }}
      />
    </Card>
  );
}