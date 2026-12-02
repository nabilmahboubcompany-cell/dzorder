import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { activatePaidSubscription } from "@/lib/subscription.server";
import { addCalendarMonths, getRenewalBase } from "@/lib/billing-domain.js";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const assertAdmin = (user) => {
  if (user?.role !== "admin") {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
};

async function audit(base44, user, action, targetType, targetId, targetName, details) {
  await base44.asServiceRole.entities.PlatformAuditLog.create({
    actor_email: user.email,
    actor_name: user.full_name || "",
    action,
    target_type: targetType,
    target_id: targetId || "",
    target_name: targetName || "",
    details: details || "",
  });
}

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;

    const [stores, orders, payments, tickets] = await Promise.all([
      db.Store.list({ sort: "-created_date", limit: 200 }),
      db.Order.aggregate({ query: {}, groupBy: "status", sum: ["total"] }),
      db.PaymentRecord.filter({ status: "pending" }, { sort: "-created_date", limit: 20 }),
      db.SupportTicket.filter({ status: "open" }, { sort: "-created_date", limit: 20 }),
    ]);

    const storeList = asArray(stores);
    const rows = orders?.rows ?? [];
    const totalOrders = rows.reduce((sum, row) => sum + (row.count || 0), 0);
    const gmv = rows
      .filter((row) => row.status === "delivered")
      .reduce((sum, row) => sum + round(row.sum_total), 0);

    const pendingList = asArray(payments).slice(0, 5).map((p) => ({
      id: p.id,
      store_name: p.store_name || "",
      plan_name: p.plan_name || "",
      amount: round(p.amount),
      method: p.method || "",
      created_date: p.created_date,
    }));

    const ticketList = asArray(tickets).slice(0, 5).map((t) => ({
      id: t.id,
      ticket_number: t.ticket_number || "",
      subject: t.subject || "",
      store_name: t.store_name || "",
      priority: t.priority || "normal",
      last_message_at: t.last_message_at || t.created_date,
    }));

    return {
      sellers: storeList.length,
      suspended: storeList.filter((s) => s.is_suspended).length,
      totalOrders,
      gmv,
      pendingPayments: asArray(payments).length,
      openTickets: asArray(tickets).length,
      pendingList,
      ticketList,
      recentStores: storeList.slice(0, 6).map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        plan_name: s.plan_name || "",
        is_suspended: !!s.is_suspended,
        created_date: s.created_date,
      })),
    };
  });

export const adminBadges = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;
    const [payments, tickets] = await Promise.all([
      db.PaymentRecord.count({ status: "pending" }),
      db.SupportTicket.count({ status: "open" }),
    ]);
    return { payments: payments || 0, tickets: tickets || 0 };
  });

export const adminSetStoreStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ store_id: z.string().min(1).max(64), suspend: z.boolean(), note: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;
    const store = await db.Store.get(data.store_id);

    const updated = await db.Store.update(store.id, { is_suspended: data.suspend });

    await db.Notification.create({
      store_id: store.id,
      title: data.suspend ? "تم تعليق المتجر" : "تم إعادة تفعيل المتجر",
      message: data.suspend
        ? data.note || "تم تعليق متجرك من طرف إدارة المنصة. تواصل مع الدعم لمزيد من المعلومات."
        : "تمت إعادة تفعيل متجرك. يمكنك متابعة العمل بشكل طبيعي.",
      type: "system",
    });

    await audit(
      context.getBase44(),
      context.user,
      data.suspend ? "store.suspend" : "store.reactivate",
      "Store",
      store.id,
      store.name,
      data.note || "",
    );

    return updated;
  });

export const adminReviewPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      payment_id: z.string().min(1).max(64),
      approve: z.boolean(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;
    const payment = await db.PaymentRecord.get(data.payment_id);
    if (!payment || payment.status !== "pending") throw new Error("عملية الدفع تمت مراجعتها مسبقاً أو غير موجودة");
    const now = new Date().toISOString();

    if (data.approve) {
      await activatePaidSubscription(db, payment, {
        months: Number(payment.period_months) || 1,
        note: data.note || "تم التحقق من إثبات الدفع من الإدارة",
        base44: context.getBase44(),
      });
    } else {
      await db.PaymentRecord.update(payment.id, {
        status: "rejected",
        reviewed_at: now,
        review_note: data.note || "",
      });
      await db.Notification.create({
        store_id: payment.store_id,
        title: "تم رفض إثبات الدفع",
        message: data.note || "يرجى التحقق من معلومات الدفع وإعادة الإرسال.",
        type: "subscription",
        link: "/billing",
      });
    }

    await audit(
      context.getBase44(),
      context.user,
      data.approve ? "payment.approve" : "payment.reject",
      "PaymentRecord",
      payment.id,
      payment.plan_name,
      `${payment.store_name} — ${round(payment.amount)} دج`,
    );

    return { success: true };
  });

export const adminUpsertSetting = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      brand_name: z.string().min(1).max(60),
      support_email: z.string().max(120).optional().nullable(),
      support_phone: z.string().max(40).optional().nullable(),
      trial_days: z.number().int().min(7).max(7),
      free_plan_enabled: z.boolean(),
      whatsapp_number: z.string().max(30).optional().nullable(),
      manual_payment_account: z.string().max(600).optional().nullable(),
      whatsapp_webhook_url: z.string().max(300).optional().nullable(),
      online_payments_enabled: z.boolean().optional(),
      announcement: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;
    const payload = {
      brand_name: data.brand_name,
      support_email: data.support_email || "",
      support_phone: data.support_phone || "",
      trial_days: data.trial_days,
      free_plan_enabled: data.free_plan_enabled,
      whatsapp_number: data.whatsapp_number || "",
      manual_payment_account: data.manual_payment_account || "",
      whatsapp_webhook_url: data.whatsapp_webhook_url || "",
      online_payments_enabled: data.online_payments_enabled !== false,
      announcement: data.announcement || "",
    };

    const setting = data.id
      ? await db.PlatformSetting.update(data.id, payload)
      : await db.PlatformSetting.create(payload);

    await audit(context.getBase44(), context.user, "settings.update", "PlatformSetting", setting.id, data.brand_name, "");
    return setting;
  });





export const adminMutateSiteContent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    entity: z.enum(["Testimonial", "Faq"]),
    action: z.enum(["create", "publish", "delete"]),
    id: z.string().max(64).optional().nullable(),
    name: z.string().max(100).optional().nullable(),
    role: z.string().max(100).optional().nullable(),
    quote: z.string().max(1200).optional().nullable(),
    question: z.string().max(240).optional().nullable(),
    answer: z.string().max(1600).optional().nullable(),
    sort_order: z.number().int().min(0).max(10000).optional(),
    is_published: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const entity = db[data.entity];

    if (data.action === "create") {
      const payload = data.entity === "Testimonial"
        ? {
            name: String(data.name || "").trim(),
            role: String(data.role || "").trim(),
            quote: String(data.quote || "").trim(),
            is_published: true,
            rating: 5,
            sort_order: data.sort_order || 0,
          }
        : {
            question: String(data.question || "").trim(),
            answer: String(data.answer || "").trim(),
            is_published: true,
            sort_order: data.sort_order || 0,
          };
      if (data.entity === "Testimonial" && (!payload.name || !payload.quote)) throw new Error("الاسم والشهادة مطلوبان");
      if (data.entity === "Faq" && (!payload.question || !payload.answer)) throw new Error("السؤال والجواب مطلوبان");
      const record = await entity.create(payload);
      await audit(base44, context.user, "site_content.create", data.entity, record.id, payload.name || payload.question, "");
      return { id: record.id };
    }

    if (!data.id) throw new Error("معرّف المحتوى مطلوب");
    const record = await entity.get(data.id).catch(() => null);
    if (!record) throw new Error("المحتوى غير موجود");

    if (data.action === "publish") {
      await entity.update(record.id, { is_published: !!data.is_published });
      await audit(base44, context.user, "site_content.publish", data.entity, record.id, record.name || record.question, String(!!data.is_published));
      return { success: true };
    }

    await entity.delete(record.id);
    await audit(base44, context.user, "site_content.delete", data.entity, record.id, record.name || record.question, "");
    return { success: true };
  });

export const adminUpsertPlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().max(64).optional().nullable(),
    name: z.string().trim().min(2).max(60),
    slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
    description: z.string().max(240).optional().nullable(),
    price_monthly: z.number().min(0).max(100000000),
    price_yearly: z.number().min(0).max(100000000),
    trial_days: z.number().int().min(0).max(7),
    sort_order: z.number().int().min(0).max(1000),
    is_active: z.boolean(),
    features: z.array(z.string().trim().min(1).max(40)).max(40),
    limits: z.object({
      max_landing_pages: z.number().int().min(0),
      max_coupons: z.number().int().min(0),
      max_team_members: z.number().int().min(0),
      max_stores: z.number().int().min(0),
    }),
    max_products: z.number().int().min(0),
    max_orders_per_month: z.number().int().min(0),
  }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const duplicate = asArray(await db.SubscriptionPlan.filter({ slug: data.slug }, { limit: 3 }))
      .find((item) => item.id !== data.id);
    if (duplicate) throw Object.assign(new Error("معرّف الباقة مستخدم مسبقاً"), { status: 409 });

    if (data.slug === "trial" && data.trial_days !== 7) throw new Error("التجربة المجانية ثابتة لمدة 7 أيام");
    if (data.slug !== "trial" && data.trial_days !== 0) throw new Error("مدة التجربة تخص باقة trial فقط");
    const payload = {
      name: data.name,
      slug: data.slug,
      description: data.description || "",
      price_monthly: round(data.price_monthly),
      price_yearly: round(data.price_yearly),
      trial_days: data.trial_days,
      sort_order: data.sort_order,
      is_active: data.is_active,
      features: [...new Set(data.features)],
      limits: data.limits,
      max_products: data.max_products,
      max_orders_per_month: data.max_orders_per_month,
    };
    const plan = data.id
      ? await db.SubscriptionPlan.update(data.id, payload)
      : await db.SubscriptionPlan.create(payload);
    await audit(base44, context.user, data.id ? "plan.update" : "plan.create", "SubscriptionPlan", plan.id, plan.name, payload.slug);
    return { id: plan.id };
  });

export const adminSetPlanActive = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ plan_id: z.string().min(1).max(64), is_active: z.boolean() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;
    const plan = await db.SubscriptionPlan.get(data.plan_id).catch(() => null);
    if (!plan) throw Object.assign(new Error("الباقة غير موجودة"), { status: 404 });
    await db.SubscriptionPlan.update(plan.id, { is_active: data.is_active });
    await audit(context.getBase44(), context.user, data.is_active ? "plan.activate" : "plan.deactivate", "SubscriptionPlan", plan.id, plan.name, "");
    return { success: true };
  });

// Manual activation: the admin picks the plan and the duration for a seller,
// after the payment was received outside the online gateway (WhatsApp, transfer…).
export const adminActivateSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      store_id: z.string().min(1).max(64),
      plan_id: z.string().min(1).max(64),
      months: z.number().int().min(1).max(12).default(1),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const db = context.getBase44().asServiceRole.entities;

    const store = await db.Store.get(data.store_id);
    const plan = await db.SubscriptionPlan.get(data.plan_id).catch(() => null);
    if (!plan) throw new Error("الخطة غير موجودة");

    const now = new Date();
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: store.id }))[0] ?? null;
    const periodBase = getRenewalBase(now, subscription?.current_period_end, subscription?.status === "active");
    const periodEnd = addCalendarMonths(periodBase, data.months).toISOString();
    const note = data.note || "تفعيل يدوي من الإدارة";

    if (subscription) {
      await db.SellerSubscription.update(subscription.id, {
        plan_id: plan.id,
        plan_name: plan.name,
        status: "active",
        billing_cycle: data.months === 12 ? "yearly" : "monthly",
        period_months: data.months,
        current_period_end: periodEnd,
        trial_ends_at: subscription.trial_ends_at || now.toISOString(),
        orders_used: 0,
        orders_period_start: now.toISOString(),
        amount_due: 0,
        requested_plan_id: "",
        requested_plan_name: "",
        notes: note,
      });
    } else {
      await db.SellerSubscription.create({
        store_id: store.id,
        plan_id: plan.id,
        plan_name: plan.name,
        status: "active",
        billing_cycle: data.months === 12 ? "yearly" : "monthly",
        period_months: data.months,
        current_period_end: periodEnd,
        orders_used: 0,
        orders_period_start: now.toISOString(),
        amount_due: 0,
        notes: note,
      });
    }

    await db.Store.update(store.id, { plan_name: plan.name, is_suspended: false });

    await db.PaymentRecord.create({
      store_id: store.id,
      store_name: store.name,
      subscription_id: subscription?.id || "",
      plan_id: plan.id,
      plan_name: plan.name,
      amount: data.months === 12 ? round(plan.price_yearly) : round(plan.price_monthly) * data.months,
      billing_cycle: data.months === 12 ? "yearly" : "monthly",
      period_months: data.months,
      method: "manual",
      status: "approved",
      payer_name: "",
      review_note: note,
      reviewed_at: now.toISOString(),
    });

    await db.Notification.create({
      store_id: store.id,
      title: "تم تفعيل حسابك",
      message: `خطة «${plan.name}» مفعّلة الآن لمدة ${data.months} شهر.`,
      type: "subscription",
      link: "/billing",
    });

    await audit(context.getBase44(), context.user, "subscription.activate", "Store", store.id, store.name, `${plan.name} — ${data.months} شهر`);

    return { success: true, plan_name: plan.name, period_end: periodEnd };
  });