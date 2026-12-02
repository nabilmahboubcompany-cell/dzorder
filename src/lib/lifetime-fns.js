import { createServerFn } from "@tanstack/react-start";
import { LIFETIME_PRICE, lifetimeOfferState } from "@/lib/lifetime";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// عرض الإطلاق: كم مقعداً بقي من 200 مقعد مدى الحياة، بلا كشف أي بيانات.
export const getLifetimeOffer = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const db = context.getBase44().asServiceRole.entities;
  const rows = asArray(await db.SubscriptionPlan.filter({ slug: "lifetime" }, { limit: 1 }));
  const plan = rows[0] || null;
  const taken = plan
    ? Number(await db.SellerSubscription.count({ plan_id: plan.id, status: "active" }).catch(() => 0)) || 0
    : 0;
  return {
    ...lifetimeOfferState({ plan, taken }),
    price: Math.round(Number(plan?.price_monthly)) || LIFETIME_PRICE,
  };
});