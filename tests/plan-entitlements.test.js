import test from "node:test";
import assert from "node:assert/strict";
import {
  assertOrderQuota,
  assertPlanCapacity,
  assertPlanFeature,
  getStorePlanContext,
} from "../src/lib/plan-entitlements.server.js";

function mockDb({ subscription = {}, plan = {}, count = 0 } = {}) {
  return {
    SellerSubscription: {
      filter: async () => [subscription],
      update: async (_id, patch) => Object.assign(subscription, patch),
    },
    SubscriptionPlan: {
      get: async () => plan,
    },
    Product: {
      count: async () => count,
    },
  };
}

const activeSubscription = {
  status: "active",
  plan_id: "plan_1",
  current_period_end: "2099-01-01T00:00:00.000Z",
  orders_used: 0,
  orders_period_start: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString(),
};

const starterPlan = {
  is_active: true,
  features: ["orders", "products"],
  max_orders_per_month: 100,
  limits: { max_products: 2 },
};

test("allows a feature included in the active plan", async () => {
  const result = await assertPlanFeature(mockDb({ subscription: activeSubscription, plan: starterPlan }), "store_1", "products");
  assert.equal(result.plan, starterPlan);
});

test("blocks a feature excluded from the plan", async () => {
  await assert.rejects(
    assertPlanFeature(mockDb({ subscription: activeSubscription, plan: starterPlan }), "store_1", "team"),
    (error) => error.code === "FEATURE_NOT_INCLUDED" && error.status === 402,
  );
});

test("enforces entity capacity before creation", async () => {
  await assert.rejects(
    assertPlanCapacity(mockDb({ subscription: activeSubscription, plan: starterPlan, count: 2 }), "store_1", {
      featureKey: "products",
      entityName: "Product",
      limitKey: "max_products",
      label: "منتج",
    }),
    (error) => error.code === "PLAN_LIMIT_REACHED",
  );
});

test("treats a zero entity limit as unlimited", async () => {
  const db = mockDb({
    subscription: activeSubscription,
    plan: { ...starterPlan, limits: { max_products: 0 } },
    count: 999,
  });
  const result = await assertPlanCapacity(db, "store_1", {
    featureKey: "products",
    entityName: "Product",
    limitKey: "max_products",
    label: "منتج",
  });
  assert.equal(result.limit, 0);
});

test("blocks expired trial subscriptions", async () => {
  await assert.rejects(
    getStorePlanContext(mockDb({
      subscription: { status: "trial", plan_id: "plan_1", trial_ends_at: "2020-01-01T00:00:00.000Z" },
      plan: starterPlan,
    }), "store_1"),
    (error) => error.code === "TRIAL_EXPIRED",
  );
});

test("blocks active subscriptions past their billing period", async () => {
  await assert.rejects(
    getStorePlanContext(mockDb({
      subscription: { ...activeSubscription, current_period_end: "2020-01-01T00:00:00.000Z" },
      plan: starterPlan,
    }), "store_1"),
    (error) => error.code === "SUBSCRIPTION_EXPIRED",
  );
});

test("enforces monthly order quota within the current quota window", async () => {
  await assert.rejects(
    assertOrderQuota(mockDb({
      subscription: { ...activeSubscription, orders_used: 100 },
      plan: starterPlan,
    }), "store_1"),
    (error) => error.code === "ORDER_QUOTA_REACHED",
  );
});

test("resets order usage when the subscription monthly quota window rolls over", async () => {
  const subscription = {
    ...activeSubscription,
    orders_used: 100,
    orders_period_start: "2026-10-20T00:00:00.000Z",
  };
  const result = await assertOrderQuota(mockDb({ subscription, plan: starterPlan }), "store_1", {
    now: new Date("2026-11-20T12:00:00.000Z"),
  });
  assert.equal(result.used, 0);
  assert.equal(result.subscription.orders_used, 0);
  assert.equal(result.subscription.orders_period_start, "2026-11-20T00:00:00.000Z");
});
