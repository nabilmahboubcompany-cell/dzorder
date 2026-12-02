import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import {
  createSlickpayInvoice,
  getSlickpayInvoice,
  slickpayConfigured,
  slickpayMode,
  slickpayWebhookUrl,
} from "@/lib/slickpay.server";
import { activatePaidSubscription } from "@/lib/subscription.server";
import { daysRemaining, maybeSendRenewalReminder, resolvePlanPayment } from "@/lib/plan-change.server";
import { isLifetimePlan, lifetimeSeatsLimit } from "@/lib/lifetime";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

function safeOrigin(value) {
  try {
    const url = new URL(String(value || ""));
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

// The origin the request actually arrived on, so a caller cannot point the
// payment return URL at a domain of their choosing.
function requestOrigin() {
  try {
    return new URL(getRequest().url).origin;
  } catch {
    return null;
  }
}

// Verifies the invoice with SlickPay (server to server) and marks the order paid.
async function syncOrderPayment(db, order) {
  if (!order?.payment_reference) return { paid: order?.payment_status === "paid", status: order?.payment_status || "unpaid" };
  let invoice;
  try {
    invoice = await getSlickpayInvoice(order.payment_reference);
  } catch {
    return { paid: false, status: order.payment_status || "unpaid" };
  }
  if (!invoice.paid) return { paid: false, status: order.payment_status === "paid" ? "paid" : "unpaid" };
  if (order.payment_status === "paid") return { paid: true, status: "paid" };

  await db.Order.update(order.id, {
    payment_status: "paid",
    payment_provider: "slickpay",
    paid_at: new Date().toISOString(),
  });
  await db.Notification.create({
    store_id: order.store_id,
    title: "تم استلام دفع إلكتروني",
    message: `الطلب ${order.order_number} دُفع عبر CIB / الذهبية بمبلغ ${round(order.total)} دج`,
    type: "payment_verified",
    link: `/orders/${order.id}`,
  });
  return { paid: true, status: "paid" };
}

export const getPaymentSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const setting = await loadPlatformSetting(db);
    const configured = slickpayConfigured();
    return {
      configured,
      online_enabled: configured && setting?.online_payments_enabled !== false,
      provider: "slickpay",
      mode: slickpayMode(),
    };
  });

export const startOrderPayment = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(6).max(80), origin: z.string().max(200).optional().nullable() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const order = asArray(await db.Order.filter({ tracking_token: data.token }))[0];
    if (!order) throw new Error("الطلب غير موجود");
    if (order.payment_status === "paid") return { payment_url: null, already_paid: true };
    if (order.payment_method !== "online") throw new Error("هذا الطلب ليس للدفع الإلكتروني");
    if (order.payment_url) return { payment_url: order.payment_url, already_paid: false };
    if (!slickpayConfigured()) throw new Error("الدفع الإلكتروني غير مهيّأ على المنصة بعد");
    const platform = await loadPlatformSetting(db);
    if (platform?.online_payments_enabled === false) throw new Error("الدفع الإلكتروني معطّل حالياً على المنصة");

    const store = await db.Store.get(order.store_id).catch(() => null);
    if (!store || !(store.payment_methods || []).includes("online")) {
      throw new Error("الدفع الإلكتروني غير متاح لهذا المتجر");
    }

    const origin = requestOrigin() || safeOrigin(data.origin);
    if (!origin) throw new Error("تعذر تحديد رابط العودة لبوابة الدفع");

    const invoice = await createSlickpayInvoice({
      amount: round(order.total),
      returnUrl: `${origin}/pay/${order.tracking_token}`,
      webhookUrl: slickpayWebhookUrl(origin),
      contact: {
        name: order.customer_name,
        phone: order.phone,
        address: [order.wilaya_name, order.municipality, order.address].filter(Boolean).join(" — "),
        note: `طلب ${order.order_number}`,
      },
    });

    await db.Order.update(order.id, {
      payment_provider: "slickpay",
      payment_reference: invoice.id,
      payment_url: invoice.url,
    });

    return { payment_url: invoice.url, already_paid: false };
  });

export const verifyOrderPayment = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(6).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const order = asArray(await db.Order.filter({ tracking_token: data.token }))[0];
    if (!order) return null;
    const result = await syncOrderPayment(db, order);
    return {
      order_number: order.order_number,
      payment_method: order.payment_method || "cod",
      payment_status: result.status,
      paid: result.paid,
      total: round(order.total),
    };
  });

export const refreshOrderPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا تملك متجراً مرتبطاً بهذا الحساب");
    requirePermission(access, "orders.write");
    const db = base44.asServiceRole.entities;
    const order = await db.Order.get(data.order_id);
    if (!order || order.store_id !== access.store.id) throw new Error("الطلب غير موجود");
    const result = await syncOrderPayment(db, order);
    return { payment_status: result.status, paid: result.paid };
  });

async function loadSellerStore(db, userId) {
  return asArray(await db.Store.filter({ created_by_id: userId }))[0] ?? null;
}

async function loadPlatformSetting(db) {
  return asArray(await db.PlatformSetting.list({ limit: 1 }))[0] ?? null;
}

// Resolves a public plan slug to the stored plan plus what the checkout page
// needs to know: whether card payment is open and what the seller already has.
export const getCheckoutPlan = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ slug: z.string().min(1).max(40) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const rows = asArray(await db.SubscriptionPlan.filter({ slug: data.slug }, { limit: 1 }));
    const plan = rows[0];
    if (!plan || plan.is_active === false) return null;

    const setting = await loadPlatformSetting(db);
    const store = await loadSellerStore(db, context.user.id);
    const subscription = store
      ? asArray(await db.SellerSubscription.filter({ store_id: store.id }, { limit: 1 }))[0] ?? null
      : null;

    return {
      plan: {
        id: plan.id,
        slug: plan.slug,
        name: plan.name,
        price_monthly: round(plan.price_monthly),
      },
      online_enabled: slickpayConfigured() && setting?.online_payments_enabled !== false,
      whatsapp: setting?.whatsapp_number || setting?.support_phone || "",
      manual_account: setting?.manual_payment_account || "",
      brand: setting?.brand_name || "DzOrder",
      store: store ? { id: store.id, name: store.name } : null,
      subscription: subscription
        ? {
            plan_id: subscription.plan_id || "",
            plan_name: subscription.plan_name || "",
            status: subscription.status || "",
            trial_ends_at: subscription.trial_ends_at || "",
            current_period_end: subscription.current_period_end || "",
          }
        : null,
    };
  });

// What the seller's billing page may offer: online card payment or WhatsApp activation.
export const getSellerBillingData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { plans: [], payments: [], product_count: 0, subscription: null, manual_account: "" };
    requirePermission(access, "store.manage");
    if (!access.isOwner) throw Object.assign(new Error("هذه المعلومات متاحة لمالك المتجر فقط"), { status: 403 });
    const db = base44.asServiceRole.entities;
    const [planRows, paymentRows, productCount, subscriptionRows] = await Promise.all([
      db.SubscriptionPlan.filter({ is_active: true }, { sort: "sort_order", limit: 20 }),
      db.PaymentRecord.filter({ store_id: access.store.id }, { sort: "-created_date", limit: 50 }),
      db.Product.count({ store_id: access.store.id }),
      db.SellerSubscription.filter({ store_id: access.store.id }, { limit: 1 }),
    ]);
    const subscription = asArray(subscriptionRows)[0] ?? null;
    const setting = await loadPlatformSetting(db);
    await maybeSendRenewalReminder(db, subscription).catch(() => {});
    return {
      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status || "",
            plan_id: subscription.plan_id || "",
            plan_name: subscription.plan_name || "",
            current_period_end: subscription.current_period_end || "",
            cancel_at_period_end: subscription.cancel_at_period_end === true,
            requested_plan_id: subscription.requested_plan_id || "",
            requested_plan_name: subscription.requested_plan_name || "",
            days_left: daysRemaining(subscription),
          }
        : null,
      manual_account: setting?.manual_payment_account || "",
      plans: asArray(planRows).map((plan) => ({
        id: plan.id,
        slug: plan.slug,
        name: plan.name,
        description: plan.description || "",
        price_monthly: round(plan.price_monthly),
        price_yearly: round(plan.price_yearly),
        features: asArray(plan.features),
        limits: plan.limits || {},
        is_active: plan.is_active !== false,
        sort_order: plan.sort_order || 0,
      })),
      payments: asArray(paymentRows).map((payment) => ({
        id: payment.id,
        created_date: payment.created_date,
        plan_name: payment.plan_name || "",
        amount: round(payment.amount),
        method: payment.method || "",
        status: payment.status || "pending",
        review_note: payment.review_note || "",
        billing_cycle: payment.billing_cycle || "monthly",
        change_kind: payment.change_kind || "new",
        period_months: round(payment.period_months),
        period_end: payment.period_end || "",
        invoice_number: payment.invoice_number || "",
        reference: payment.reference || "",
        payer_name: payment.payer_name || "",
      })),
      product_count: round(productCount),
    };
  });

export const getBillingInfo = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const setting = await loadPlatformSetting(db);
    const configured = slickpayConfigured();
    return {
      configured,
      mode: slickpayMode(),
      online_enabled: configured && setting?.online_payments_enabled !== false,
      whatsapp: setting?.whatsapp_number || setting?.support_phone || "",
      manual_account: setting?.manual_payment_account || "",
      brand: setting?.brand_name || "DzOrder",
      trial_days: round(setting?.trial_days) || 7,
    };
  });

export const startSubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      plan_id: z.string().min(1).max(64),
      billing_cycle: z.enum(["monthly", "yearly"]).default("monthly"),
      months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]).optional(),
      origin: z.string().max(200),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = await loadSellerStore(db, context.user.id);
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const setting = await loadPlatformSetting(db);
    if (setting?.online_payments_enabled === false) {
      throw new Error("الدفع الإلكتروني معطّل حالياً. تواصل معنا عبر واتساب.");
    }
    if (!slickpayConfigured()) throw new Error("الدفع الإلكتروني غير مهيّأ على المنصة بعد");

    const plan = await db.SubscriptionPlan.get(data.plan_id).catch(() => null);
    if (!plan || plan.is_active === false) throw new Error("الخطة غير متاحة حالياً");

    const subscription = asArray(await db.SellerSubscription.filter({ store_id: store.id }))[0] ?? null;
    const currentPlan = subscription?.plan_id
      ? await db.SubscriptionPlan.get(subscription.plan_id).catch(() => null)
      : null;
    // مدى الحياة: دفعة واحدة بالسعر الكامل، لا ترقية تناسبية ولا مقاعد إضافية.
    const lifetime = isLifetimePlan(plan);
    if (lifetime) {
      const taken = Number(await db.SellerSubscription.count({ plan_id: plan.id, status: "active" }).catch(() => 0)) || 0;
      if (taken >= lifetimeSeatsLimit(plan)) throw new Error("انتهت مقاعد عرض مدى الحياة. تواصل معنا للانتظار.");
    }
    const change = lifetime
      ? { kind: "new", amount: round(plan.price_monthly), period_months: 1, billing_cycle: "monthly", proration_credit: 0 }
      : resolvePlanPayment({
          plan,
          months: data.months ?? data.billing_cycle ?? 1,
          currentPlan,
          subscription,
        });
    if (change.kind === "downgrade") {
      throw Object.assign(new Error("تخفيض الخطة يُطبَّق من صفحة الاشتراك في تاريخ التجديد"), {
        code: "DOWNGRADE_REQUIRED",
      });
    }
    const billingCycle = change.billing_cycle;
    const months = change.period_months;
    const amount = change.amount;
    if (amount < 1) throw new Error("هذه الخطة مجانية ولا تحتاج دفعاً");

    const origin = requestOrigin() || safeOrigin(data.origin);
    if (!origin) throw new Error("تعذر تحديد رابط العودة لبوابة الدفع");

    const payment = await db.PaymentRecord.create({
      store_id: store.id,
      store_name: store.name,
      subscription_id: subscription?.id || "",
      plan_id: plan.id,
      plan_name: plan.name,
      amount,
      billing_cycle: billingCycle,
      period_months: months,
      change_kind: change.kind,
      proration_credit: change.proration_credit,
      method: "cib",
      status: "pending",
      payer_name: context.user.full_name || "",
    });

    const invoice = await createSlickpayInvoice({
      amount,
      returnUrl: `${origin}/billing?verify=${payment.id}`,
      webhookUrl: slickpayWebhookUrl(origin),
      description: `اشتراك ${plan.name} — ${store.name}`,
      contact: {
        name: context.user.full_name || store.name,
        phone: store.phone || context.user.phone || "",
        email: context.user.email,
        address: store.wilaya_name || "",
        note: `اشتراك ${plan.name} — ${store.name}`,
      },
    });

    await db.PaymentRecord.update(payment.id, { reference: invoice.id });

    if (subscription) {
      await db.SellerSubscription.update(subscription.id, {
        requested_plan_id: plan.id,
        requested_plan_name: plan.name,
      });
    }

    return { payment_url: invoice.url, payment_id: payment.id };
  });

export const verifySubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ payment_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const payment = await db.PaymentRecord.get(data.payment_id).catch(() => null);
    if (!payment) return null;

    const store = await loadSellerStore(db, context.user.id);
    if (!store || store.id !== payment.store_id) throw new Error("غير مصرح لك بهذه العملية");

    if (payment.status === "approved") {
      return { status: "approved", invoice_number: payment.invoice_number || "", plan_name: payment.plan_name || "", amount: round(payment.amount) };
    }
    if (!payment.reference) return { status: payment.status, invoice_number: "", plan_name: payment.plan_name || "", amount: round(payment.amount) };

    const invoice = await getSlickpayInvoice(payment.reference).catch(() => null);
    if (!invoice?.paid) {
      return { status: payment.status, invoice_number: "", plan_name: payment.plan_name || "", amount: round(payment.amount) };
    }

    const result = await activatePaidSubscription(db, payment, {
      note: "دفع إلكتروني مؤكد",
      base44: context.getBase44(),
    });
    return {
      status: "approved",
      invoice_number: result.invoice_number || "",
      plan_name: payment.plan_name || "",
      amount: round(payment.amount),
    };
  });

// What a plan switch costs right now: a prorated difference for upgrades, a
// scheduled change for downgrades, the full price otherwise.
export const previewPlanChange = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string().min(1).max(64), months: z.number().int().min(1).max(12).default(1) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = await loadSellerStore(db, context.user.id);
    if (!store) return null;
    const plan = await db.SubscriptionPlan.get(data.plan_id).catch(() => null);
    if (!plan || plan.is_active === false) return null;
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: store.id }, { limit: 1 }))[0] ?? null;
    const currentPlan = subscription?.plan_id
      ? await db.SubscriptionPlan.get(subscription.plan_id).catch(() => null)
      : null;
    const change = resolvePlanPayment({ plan, months: data.months, currentPlan, subscription });
    return {
      kind: change.kind,
      amount: change.amount,
      proration_credit: change.proration_credit,
      remaining_days: change.remaining_days,
      period_months: change.period_months,
      plan_name: plan.name,
      current_plan_name: currentPlan?.name || "",
      current_price: round(currentPlan?.price_monthly),
      new_price: round(plan.price_monthly),
    };
  });

// A downgrade never charges or refunds: it takes effect at the next renewal.
export const schedulePlanChange = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string().min(1).max(64).nullable().optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    if (!access.isOwner) throw Object.assign(new Error("تغيير الاشتراك متاح لمالك المتجر فقط"), { status: 403 });
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: access.store.id }, { limit: 1 }))[0] ?? null;
    if (!subscription) throw new Error("لا يوجد اشتراك لتغييره");

    if (!data.plan_id) {
      await db.SellerSubscription.update(subscription.id, { requested_plan_id: "", requested_plan_name: "" });
      return { scheduled_plan_name: "" };
    }

    const plan = await db.SubscriptionPlan.get(data.plan_id).catch(() => null);
    if (!plan || plan.is_active === false) throw new Error("الخطة غير متاحة حالياً");
    await db.SellerSubscription.update(subscription.id, {
      requested_plan_id: plan.id,
      requested_plan_name: plan.name,
    });
    return { scheduled_plan_name: plan.name };
  });

export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ immediate: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    if (!access.isOwner) throw Object.assign(new Error("إلغاء الاشتراك متاح لمالك المتجر فقط"), { status: 403 });
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: access.store.id }, { limit: 1 }))[0] ?? null;
    if (!subscription) throw new Error("لا يوجد اشتراك نشط لإلغائه");
    const now = new Date().toISOString();

    const patch = data.immediate
      ? { status: "cancelled", cancel_at_period_end: false, cancelled_at: now, current_period_end: now }
      : { cancel_at_period_end: true, cancelled_at: now };

    await db.SellerSubscription.update(subscription.id, patch);
    await db.Notification.create({
      store_id: access.store.id,
      title: data.immediate ? "تم إلغاء الاشتراك" : "تم إلغاء التجديد التلقائي",
      message: data.immediate
        ? "توقف اشتراكك الآن. يمكنك إعادة التفعيل باختيار خطة من صفحة الاشتراك."
        : `يبقى اشتراكك فعالاً حتى ${new Date(subscription.current_period_end || Date.now()).toISOString().slice(0, 10)}، ولن يُجدَّد بعده.`,
      type: "subscription",
      link: "/billing",
    }).catch(() => {});

    return { status: patch.status || subscription.status, cancel_at_period_end: patch.cancel_at_period_end === true };
  });

export const resumeSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    if (!access.isOwner) throw Object.assign(new Error("تعديل الاشتراك متاح لمالك المتجر فقط"), { status: 403 });
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: access.store.id }, { limit: 1 }))[0] ?? null;
    if (!subscription) throw new Error("لا يوجد اشتراك");
    await db.SellerSubscription.update(subscription.id, {
      cancel_at_period_end: false,
      cancelled_at: "",
      status: subscription.status === "cancelled" ? "active" : subscription.status,
    });
    return { status: "active" };
  });

// One invoice for the seller who owns the payment (admins may open any).
export const getInvoice = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ payment_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const payment = await db.PaymentRecord.get(data.payment_id).catch(() => null);
    if (!payment || payment.status !== "approved") return null;
    if (context.user.role !== "admin") {
      const store = await loadSellerStore(db, context.user.id);
      if (!store || store.id !== payment.store_id) throw Object.assign(new Error("غير مصرح لك بهذه الفاتورة"), { status: 403 });
    }
    const [store, setting] = await Promise.all([
      db.Store.get(payment.store_id).catch(() => null),
      loadPlatformSetting(db),
    ]);
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: payment.store_id }, { limit: 1 }))[0] ?? null;
    return {
      invoice_number: payment.invoice_number || "",
      created_date: payment.created_date,
      reviewed_at: payment.reviewed_at || payment.paid_at || "",
      plan_name: payment.plan_name || "",
      amount: round(payment.amount),
      method: payment.method || "manual",
      reference: payment.reference || "",
      change_kind: payment.change_kind || "new",
      period_months: round(payment.period_months),
      period_start: payment.period_start || "",
      period_end: payment.period_end || subscription?.current_period_end || "",
      store_name: store?.name || payment.store_name || "",
      payer_name: payment.payer_name || "",
      seller_email: context.user.role === "admin" ? "" : context.user.email || "",
      brand: setting?.brand_name || "DzOrder",
      support_email: setting?.support_email || "",
      support_phone: setting?.support_phone || "",
    };
  });