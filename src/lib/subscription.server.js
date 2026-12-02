// Shared subscription activation used by online payment verification, the
// SlickPay webhook and the admin review. Callers pass a service-role entity
// client. Activation is idempotent: a payment is applied at most once.
import { addCalendarMonths, getRenewalBase } from "@/lib/billing-domain.js";
import { allocateInvoiceNumber, sendPaymentReceipt } from "@/lib/plan-change.server.js";
import { isLifetimePlan, lifetimeSeatsLimit } from "@/lib/lifetime";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export const PERIOD_DAYS = 30;

export async function activatePaidSubscription(db, payment, { months = 1, note = "دفع إلكتروني مؤكد", base44 } = {}) {
  const fresh = await db.PaymentRecord.get(payment.id).catch(() => null);
  if (!fresh) throw new Error("عملية الدفع غير موجودة");
  if (fresh.status === "approved") {
    return { already_active: true, invoice_number: fresh.invoice_number || "", period_end: fresh.period_end || "" };
  }

  const now = new Date();
  const kind = fresh.change_kind || "new";
  const durationMonths = Math.max(1, Math.min(12, Number(fresh.period_months) || months || 1));
  const subscription = asArray(await db.SellerSubscription.filter({ store_id: fresh.store_id }))[0] ?? null;
  const invoiceNumber = fresh.invoice_number || (await allocateInvoiceNumber(db));

  // خطة مدى الحياة: تُفعَّل مرة واحدة، بلا تاريخ انتهاء، وبحد 200 مقعد.
  const plan = fresh.plan_id ? await db.SubscriptionPlan.get(fresh.plan_id).catch(() => null) : null;
  const lifetime = isLifetimePlan(plan);
  if (lifetime) {
    const alreadyOnPlan = subscription?.plan_id === fresh.plan_id && subscription?.status === "active";
    if (!alreadyOnPlan) {
      const taken =
        Number(await db.SellerSubscription.count({ plan_id: fresh.plan_id, status: "active" }).catch(() => 0)) || 0;
      if (taken >= lifetimeSeatsLimit(plan)) {
        throw new Error("انتهت مقاعد عرض مدى الحياة (200 مقعد). تواصل مع الدعم.");
      }
    }
  }

  let periodEnd;
  let periodStart;

  if (kind === "upgrade" && subscription) {
    // An upgrade keeps the running period: the seller paid only the prorated
    // difference, so the end date and the order counter stay untouched.
    periodEnd = subscription.current_period_end || addCalendarMonths(now, durationMonths).toISOString();
    periodStart = subscription.orders_period_start || now.toISOString();
    await db.SellerSubscription.update(subscription.id, {
      plan_id: fresh.plan_id || subscription.plan_id,
      plan_name: fresh.plan_name || subscription.plan_name,
      status: "active",
      cancel_at_period_end: false,
      cancelled_at: "",
      amount_due: 0,
      requested_plan_id: "",
      requested_plan_name: "",
    });
  } else {
    const periodBase = getRenewalBase(now, subscription?.current_period_end, subscription?.status === "active");
    // اشتراك مدى الحياة لا ينتهي: بلا تاريخ تجديد ولا تذكير دفع.
    periodEnd = lifetime ? "" : addCalendarMonths(periodBase, durationMonths).toISOString();
    periodStart = now.toISOString();

    if (subscription) {
      await db.SellerSubscription.update(subscription.id, {
        plan_id: fresh.plan_id || subscription.plan_id,
        plan_name: fresh.plan_name || subscription.plan_name,
        status: "active",
        billing_cycle: fresh.billing_cycle || (durationMonths === 12 ? "yearly" : "monthly"),
        period_months: durationMonths,
        current_period_end: periodEnd,
        trial_ends_at: subscription.trial_ends_at || now.toISOString(),
        orders_used: 0,
        orders_period_start: now.toISOString(),
        amount_due: 0,
        cancel_at_period_end: false,
        cancelled_at: "",
        renewal_reminder_at: "",
        requested_plan_id: "",
        requested_plan_name: "",
      });
    } else {
      await db.SellerSubscription.create({
        store_id: fresh.store_id,
        plan_id: fresh.plan_id || "",
        plan_name: fresh.plan_name || "",
        status: "active",
        billing_cycle: fresh.billing_cycle || (durationMonths === 12 ? "yearly" : "monthly"),
        period_months: durationMonths,
        current_period_end: periodEnd,
        orders_used: 0,
        orders_period_start: now.toISOString(),
        amount_due: 0,
      });
    }
  }

  await db.Store.update(fresh.store_id, { plan_name: fresh.plan_name || "", is_suspended: false });

  const approved = await db.PaymentRecord.update(fresh.id, {
    status: "approved",
    reviewed_at: now.toISOString(),
    review_note: note,
    invoice_number: invoiceNumber,
    paid_at: fresh.paid_at || now.toISOString(),
    period_start: periodStart,
    period_end: periodEnd,
  });

  const store = await db.Store.get(fresh.store_id).catch(() => null);
  await sendPaymentReceipt({
    base44,
    db,
    payment: { ...fresh, invoice_number: invoiceNumber },
    store,
    periodEnd,
  });

  base44?.analytics?.track({ eventName: "subscription_activated" });

  return { period_end: periodEnd, invoice_number: invoiceNumber, payment: approved };
}