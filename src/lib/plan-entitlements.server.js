// Server-side plan enforcement. Every write path must use these helpers;
// UI visibility is not a security or billing boundary.
import { getMonthlyQuotaWindow } from "./billing-domain.js";

const asArray = (result) => (Array.isArray(result) ? result : (result?.items ?? []));
const fail = (message, code = "PLAN_LIMIT_REACHED") =>
  Object.assign(new Error(message), { status: 402, code });

export async function getStorePlanContext(db, storeId) {
  const subscriptions = asArray(await db.SellerSubscription.filter({ store_id: storeId }, { limit: 2 }));
  const subscription = subscriptions[0] || null;
  if (!subscription) throw fail("لا يوجد اشتراك مرتبط بهذا المتجر. يرجى اختيار خطة للمتابعة.", "SUBSCRIPTION_REQUIRED");

  const now = Date.now();
  if (["expired", "cancelled", "pending"].includes(subscription.status)) {
    throw fail("اشتراكك غير نشط حالياً. اختر خطة أو جدّد اشتراكك للمتابعة.", "SUBSCRIPTION_INACTIVE");
  }
  if (subscription.status === "trial" && subscription.trial_ends_at) {
    const trialEnd = new Date(subscription.trial_ends_at).getTime();
    if (Number.isFinite(trialEnd) && trialEnd <= now) {
      throw fail("انتهت فترة التجربة. اختر خطة للمتابعة.", "TRIAL_EXPIRED");
    }
  }
  if (subscription.status === "active" && subscription.current_period_end) {
    const periodEnd = new Date(subscription.current_period_end).getTime();
    if (Number.isFinite(periodEnd) && periodEnd <= now) {
      throw fail("انتهت مدة اشتراكك. جدّد الاشتراك للمتابعة.", "SUBSCRIPTION_EXPIRED");
    }
  }

  const plan = subscription.plan_id
    ? await db.SubscriptionPlan.get(subscription.plan_id).catch(() => null)
    : null;
  if (!plan || plan.is_active === false) {
    throw fail("الخطة المرتبطة بمتجرك غير متاحة حالياً. تواصل مع الدعم.", "PLAN_UNAVAILABLE");
  }
  return { subscription, plan };
}

export async function assertPlanFeature(db, storeId, featureKey) {
  const context = await getStorePlanContext(db, storeId);
  const features = Array.isArray(context.plan.features) ? context.plan.features : [];
  if (!features.includes(featureKey)) {
    throw fail("هذه الميزة غير متاحة في خطتك الحالية. قم بترقية الاشتراك للمتابعة.", "FEATURE_NOT_INCLUDED");
  }
  return context;
}

// Orders never get refused for quota reasons: past the monthly limit (or after a
// trial expired) they keep arriving, flagged `over_quota`, and the seller only
// sees a masked customer number until a plan is chosen.
export async function assertOrderQuota(db, storeId, { now = new Date() } = {}) {
  let plan;
  let currentSubscription;
  try {
    ({ plan, subscription: currentSubscription } = await assertPlanFeature(db, storeId, "orders"));
  } catch (error) {
    const soft = ["TRIAL_EXPIRED", "SUBSCRIPTION_EXPIRED", "SUBSCRIPTION_INACTIVE", "FEATURE_NOT_INCLUDED"];
    if (!soft.includes(error?.code)) throw error;
    const subscription = asArray(await db.SellerSubscription.filter({ store_id: storeId }, { limit: 1 }))[0] ?? null;
    if (!subscription) throw error;
    return {
      plan: null,
      subscription,
      limit: 0,
      used: Math.max(0, Number(subscription.orders_used) || 0),
      window: null,
      over_quota: true,
      reason: error.code,
    };
  }

  const window = getMonthlyQuotaWindow(now, currentSubscription.orders_period_start);
  const currentStart = new Date(currentSubscription.orders_period_start || 0).getTime();
  let subscription = currentSubscription;
  if (!Number.isFinite(currentStart) || currentStart !== new Date(window.start_at).getTime()) {
    const updated = await db.SellerSubscription.update(currentSubscription.id, {
      orders_used: 0,
      orders_period_start: window.start_at,
    });
    subscription = updated || { ...currentSubscription, orders_used: 0, orders_period_start: window.start_at };
  }
  const limit = Math.max(0, Number(plan.max_orders_per_month) || 0);
  const used = Math.max(0, Number(subscription.orders_used) || 0);
  return { plan, subscription, limit, used, window, over_quota: limit > 0 && used >= limit };
}

// 80% of the monthly limit is the point where the dashboard warns the seller.
export function quotaAlert(subscription, plan) {
  const limit = Math.max(0, Number(plan?.max_orders_per_month) || 0);
  const used = Math.max(0, Number(subscription?.orders_used) || 0);
  if (!limit) return { limit: 0, used, percent: 0, warn: false, over: false };
  const percent = Math.round((used / limit) * 100);
  return { limit, used, percent, warn: percent >= 80, over: used >= limit };
}

export async function assertPlanCapacity(
  db,
  storeId,
  { featureKey, entityName, limitKey, label, additional = 1 },
) {
  const { plan, subscription } = await assertPlanFeature(db, storeId, featureKey);
  const limit = Math.max(0, Number(plan.limits?.[limitKey] ?? plan[limitKey]) || 0);
  if (limit === 0) return { plan, subscription, limit: 0, used: 0 };

  const used = Number(await db[entityName].count({ store_id: storeId })) || 0;
  if (used + additional > limit) {
    throw fail(`وصلت إلى الحد الأقصى في خطتك: ${used}/${limit} ${label}. قم بترقية الاشتراك لإضافة المزيد.`);
  }
  return { plan, subscription, limit, used };
}