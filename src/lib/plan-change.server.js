// Shared subscription commerce rules: what a plan change costs, sequential
// invoice numbers, and the receipts a seller gets after a payment is accepted.
import { getBillingQuote } from "@/lib/billing-domain.js";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const DAY_MS = 86400000;

export function daysRemaining(subscription, now = new Date()) {
  const end = new Date(subscription?.current_period_end || 0).getTime();
  if (!Number.isFinite(end) || end <= now.getTime()) return 0;
  return Math.ceil((end - now.getTime()) / DAY_MS);
}

// A seller on an active plan who switches plans pays (or is credited) only the
// prorated difference for the days left in the current period. Everyone else
// pays the full price of the chosen duration.
export function resolvePlanPayment({ plan, months = 1, currentPlan, subscription, now = new Date() }) {
  const quote = getBillingQuote(plan, months);
  const remaining = subscription?.status === "active" ? daysRemaining(subscription, now) : 0;
  const currentMonthly = round(currentPlan?.price_monthly);
  const targetMonthly = round(plan?.price_monthly);

  if (!remaining || !currentMonthly) {
    return {
      kind: subscription?.status === "active" ? "renewal" : "new",
      amount: quote.amount,
      period_months: quote.period_months,
      billing_cycle: quote.billing_cycle,
      discount: quote.discount,
      proration_credit: 0,
      remaining_days: 0,
    };
  }

  const delta = round(((targetMonthly - currentMonthly) * remaining) / 30);
  if (targetMonthly > currentMonthly) {
    return {
      kind: "upgrade",
      amount: Math.max(0, delta),
      period_months: 0,
      billing_cycle: quote.billing_cycle,
      discount: 0,
      proration_credit: 0,
      remaining_days: remaining,
    };
  }
  if (targetMonthly < currentMonthly) {
    return {
      kind: "downgrade",
      amount: 0,
      period_months: 0,
      billing_cycle: quote.billing_cycle,
      discount: 0,
      proration_credit: Math.abs(delta),
      remaining_days: remaining,
    };
  }
  return {
    kind: "renewal",
    amount: quote.amount,
    period_months: quote.period_months,
    billing_cycle: quote.billing_cycle,
    discount: quote.discount,
    proration_credit: 0,
    remaining_days: remaining,
  };
}

// DZ-2026-00042 — one counter on the platform settings row.
export async function allocateInvoiceNumber(db) {
  const rows = asArray(await db.PlatformSetting.list({ limit: 1 }));
  const setting = rows[0] ?? (await db.PlatformSetting.create({ brand_name: "DzOrder" }));
  const next = round(setting.invoice_seq) + 1;
  await db.PlatformSetting.update(setting.id, { invoice_seq: next });
  return `DZ-${new Date().getUTCFullYear()}-${String(next).padStart(5, "0")}`;
}

async function sellerContact(db, store) {
  if (!store?.created_by_id) return null;
  try {
    return await db.User.get(store.created_by_id);
  } catch {
    return null;
  }
}

// In-app notification, an email receipt and an optional WhatsApp gateway call.
// Every channel is best effort: a missing integration never blocks activation.
export async function sendPaymentReceipt({ base44, db, payment, store, periodEnd }) {
  const service = base44?.asServiceRole;
  const setting = asArray(await db.PlatformSetting.list({ limit: 1 }))[0] ?? null;
  const brand = setting?.brand_name || "DzOrder";
  const amount = round(payment.amount);
  const invoice = payment.invoice_number ? ` — فاتورة ${payment.invoice_number}` : "";
  const line = `خطة «${payment.plan_name}» مطلوبة على متجر «${store?.name || payment.store_name || ""}» بمبلغ ${amount} دج${invoice}.`;

  await db.Notification.create({
    store_id: payment.store_id,
    title: "تم تفعيل اشتراكك",
    message: line,
    type: "subscription",
    link: "/billing",
  }).catch(() => {});

  const seller = await sellerContact(db, store);
  const sendEmail = service?.integrations?.Core?.SendEmail;
  if (seller?.email && typeof sendEmail === "function") {
    try {
      await sendEmail({
        to: seller.email,
        from_name: brand,
        subject: `تم تفعيل اشتراكك في ${brand}${payment.invoice_number ? ` — ${payment.invoice_number}` : ""}`,
        body: [
          `مرحباً ${seller.full_name || ""},`,
          "",
          line,
          periodEnd ? `ينتهي الاشتراك في: ${new Date(periodEnd).toISOString().slice(0, 10)}` : "",
          "",
          `يمكنك تحميل الفاتورة من صفحة الاشتراك والفواتير في ${brand}.`,
        ]
          .filter(Boolean)
          .join("\n"),
      });
    } catch {
      // Email is a courtesy channel; activation never depends on it.
    }
  }

  if (setting?.whatsapp_webhook_url) {
    try {
      await fetch(setting.whatsapp_webhook_url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: store?.phone || "", message: `${brand}: ${line}` }),
      });
    } catch {
      // Same for the WhatsApp gateway.
    }
  }
}

// A single reminder when three days or less are left before the period ends.
export async function maybeSendRenewalReminder(db, subscription) {
  if (!subscription || subscription.status !== "active" || subscription.cancel_at_period_end) return null;
  const days = daysRemaining(subscription);
  if (!days || days > 3) return null;
  if (subscription.renewal_reminder_at) {
    const sentAt = new Date(subscription.renewal_reminder_at).getTime();
    if (Number.isFinite(sentAt) && Date.now() - sentAt < 3 * DAY_MS) return null;
  }
  const now = new Date().toISOString();
  await db.SellerSubscription.update(subscription.id, { renewal_reminder_at: now }).catch(() => {});
  await db.Notification.create({
    store_id: subscription.store_id,
    title: "اشتراكك يقترب من الانتهاء",
    message: `باقي ${days} أيام على انتهاء خطة «${subscription.plan_name}». جدّد الآن حتى لا تتوقف أدوات متجرك.`,
    type: "subscription",
    link: "/billing",
  }).catch(() => {});
  return days;
}