import { Link } from "@tanstack/react-router";
import { MessageCircle, Phone, MapPin, UserCheck, RotateCcw, Wallet, PackageCheck, ShieldAlert } from "lucide-react";
import { Panel, PanelHeader, StatusBadge } from "@/components/dashboard/ui";
import { formatDateTime, formatMoney } from "@/lib/constants";
import { maskPhone } from "@/lib/plans";

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-md border border-border bg-paper-2 px-2.5 py-2">
      <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p className={`num mt-1 text-[14px] font-semibold ${tone || "text-foreground"}`}>{value}</p>
    </div>
  );
}

export function OrderCustomerPanel({ order, summary, relatedOrders, waHref }) {
  const duplicates = relatedOrders?.length ?? 0;

  return (
    <Panel>
      <PanelHeader
        title="بيانات الزبون"
        description={duplicates ? `${duplicates} طلب آخر مسجل بنفس الرقم` : "أول طلب بهذا الرقم"}
        action={
          duplicates ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
              رقم مكرر
            </span>
          ) : null
        }
      />

      <div className="grid gap-3 px-4 py-4 text-[13px] sm:grid-cols-2 sm:px-5">
        <div>
          <p className="text-[11px] text-muted-foreground">الاسم</p>
          <p className="mt-0.5 font-semibold text-foreground">{order.customer_name}</p>
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">الهاتف</p>
          <p className="num mt-0.5 flex items-center gap-1.5 text-foreground" dir="ltr">
            <Phone className="h-3.5 w-3.5 text-muted-foreground" />{" "}
            {order.quota_over ? maskPhone(order.phone) : order.phone}
          </p>
          {order.quota_over ? (
            <p className="mt-1 text-[10.5px] leading-relaxed text-amber-700">
              الرقم مخفي لأنك تجاوزت حد خطتك.{" "}
              <Link to="/billing" className="font-semibold underline">
                ترقية الاشتراك
              </Link>
            </p>
          ) : null}
        </div>
        {order.secondary_phone ? (
          <div>
            <p className="text-[11px] text-muted-foreground">هاتف ثانٍ</p>
            <p className="num mt-0.5 text-foreground" dir="ltr">
              {order.quota_over ? maskPhone(order.secondary_phone) : order.secondary_phone}
            </p>
          </div>
        ) : null}
        <div>
          <p className="text-[11px] text-muted-foreground">الولاية</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-foreground">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> {order.wilaya_name || "—"} — {order.municipality || "—"}
          </p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-[11px] text-muted-foreground">العنوان</p>
          <p className="mt-0.5 text-foreground">{order.address || "—"}</p>
        </div>

        {waHref ? (
          <div className="sm:col-span-2">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-[12px] font-semibold text-accent-foreground hover:bg-accent/80"
            >
              <MessageCircle className="h-3.5 w-3.5" /> مراسلة عبر واتساب
            </a>
          </div>
        ) : null}

        {order.notes ? (
          <div className="sm:col-span-2 rounded-md bg-amber-50 px-3 py-2 text-[12px] leading-6 text-amber-800">
            ملاحظات: {order.notes}
          </div>
        ) : null}
      </div>

      <div className="border-t border-border px-4 py-4 sm:px-5">
        <p className="text-[11.5px] font-semibold text-muted-foreground">سجل الزبون في متجرك</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat icon={UserCheck} label="كل الطلبات" value={summary.orders} />
          <Stat icon={PackageCheck} label="مُسلّمة" value={summary.delivered} tone="text-emerald-600" />
          <Stat icon={RotateCcw} label="مرتجعة" value={summary.returned ?? 0} tone="text-orange-600" />
          <Stat icon={Wallet} label="قيمة المُسلّم" value={formatMoney(summary.spent)} />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat
            icon={PackageCheck}
            label="نسبة التسليم"
            value={summary.delivery_rate == null ? "—" : `${summary.delivery_rate}%`}
            tone="text-foreground"
          />
          <Stat icon={RotateCcw} label="مرتجعة/ملغاة" value={summary.failed ?? 0} tone="text-red-600" />
        </div>

        {summary.blocked ? (
          <div className="mt-2 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>زبون محظور — سبب الحظر: {summary.blocked_reason || "غير مسجل"}</span>
          </div>
        ) : null}

        {relatedOrders?.length ? (
          <div className="mt-3 space-y-1">
            {relatedOrders.slice(0, 6).map((related) => (
              <Link
                key={related.id}
                to="/orders/$orderId"
                params={{ orderId: related.id }}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[12.5px] transition-colors hover:bg-paper-2"
              >
                <span className="num text-muted-foreground">{related.order_number}</span>
                <span className="num font-semibold text-foreground">{formatMoney(related.total)}</span>
                <StatusBadge status={related.status} />
              </Link>
            ))}
          </div>
        ) : null}

        {summary.last_order ? (
          <p className="mt-3 text-[11px] text-muted-foreground">آخر طلب: {formatDateTime(summary.last_order)}</p>
        ) : null}
      </div>
    </Panel>
  );
}