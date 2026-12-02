import test from "node:test";
import assert from "node:assert/strict";
import {
  breakEvenAdCost,
  computeNetProfit,
  orderCostFromRules,
  periodRange,
  prorateFixedCosts,
  simulateProductStudy,
} from "../src/lib/profit.js";

test("net profit subtracts every cost line from what was collected", () => {
  const result = computeNetProfit({
    collected: 100000,
    purchaseCost: 30000,
    deliveryPaid: 9000,
    deliveryCharged: 4000,
    returns: 5000,
    adSpend: 20000,
    fixedCosts: 6000,
    perOrderCosts: 1000,
  });
  // 100000 − 30000 − (9000−4000) − 5000 − 20000 − 6000 − 1000
  assert.equal(result.netDelivery, 5000);
  assert.equal(result.netProfit, 33000);
  assert.equal(result.margin, 33);
});

test("a loss is reported as a negative net profit, never clamped", () => {
  const result = computeNetProfit({ collected: 10000, purchaseCost: 8000, adSpend: 5000 });
  assert.equal(result.netProfit, -3000);
  assert.equal(result.margin, -30);
});

test("delivery charged to the customer reduces the net delivery cost", () => {
  const result = computeNetProfit({ collected: 50000, deliveryPaid: 8000, deliveryCharged: 8000 });
  assert.equal(result.netDelivery, 0);
  assert.equal(result.netProfit, 50000);
});

test("per-order rules add up fixed, COD percentage and revenue percentage", () => {
  const rules = [
    { calc: "per_order", value: 100, is_active: true },
    { calc: "percent_cod", value: 2, is_active: true }, // 2% of 50000 = 1000
    { calc: "percent_revenue", value: 1, is_active: true }, // 1% of 50000 = 500
    { calc: "per_order", value: 999, is_active: false },
  ];
  assert.equal(orderCostFromRules(rules, { total: 50000, payment_method: "cod" }), 1600);
});

test("a prepaid order pays no COD percentage", () => {
  const rules = [{ calc: "percent_cod", value: 3, is_active: true }];
  assert.equal(orderCostFromRules(rules, { total: 40000, payment_method: "cash" }), 0);
});

test("fixed costs are prorated to the reporting window", () => {
  const monthly = [{ amount: 30000, frequency: "monthly", is_active: true }];
  // 30 days out of a 30.4375-day month ≈ 29569 DZD
  const prorated = prorateFixedCosts(monthly, { from: "2026-11-01", to: "2026-11-30" });
  assert.equal(Math.round(prorated), 29569);
});

test("fixed costs outside their active window are not charged", () => {
  const costs = [{ amount: 10000, frequency: "monthly", is_active: true, start_date: "2026-12-01" }];
  assert.equal(prorateFixedCosts(costs, { from: "2026-11-01", to: "2026-11-30" }), 0);
});

test("period range compares against an equal previous window", () => {
  const range = periodRange("7d", { now: new Date("2026-11-21T10:00:00Z") });
  assert.equal(range.from, "2026-11-15");
  assert.equal(range.to, "2026-11-21");
  assert.equal(range.days, 7);
  assert.equal(range.previousFrom, "2026-11-08");
  assert.equal(range.previousTo, "2026-11-14");
});

test("last month covers the whole previous calendar month", () => {
  const range = periodRange("last_month", { now: new Date("2026-11-21T10:00:00Z") });
  assert.equal(range.from, "2026-10-01");
  assert.equal(range.to, "2026-10-31");
  assert.equal(range.previousFrom, "2026-08-31");
  assert.equal(range.previousTo, "2026-09-30");
});

test("break-even ad cost is what remains after goods and delivery", () => {
  assert.equal(
    breakEvenAdCost({ price: 5000, productCost: 1500, deliveryPaid: 800, deliveryCharged: 300, perOrderCost: 100 }),
    2900,
  );
});

test("product study simulator keeps what is left per delivered order and per day", () => {
  const study = simulateProductStudy({
    price: 5000,
    productCost: 1500,
    deliveryPaid: 800,
    deliveryCharged: 300,
    adCostPerConfirmed: 1200,
    perOrderCost: 100,
    confirmRate: 50,
    deliveryRate: 80,
    ordersPerDay: 20,
  });
  // margin before ads = 5000 − 1500 − 500 − 100 = 2900
  // ad per delivered = 1200 / 0.8 = 1500 → 1400 per delivered
  // 20 leads × 0.5 × 0.8 = 8 delivered/day → 11200/day
  assert.equal(study.marginBeforeAds, 2900);
  assert.equal(study.adCostPerDelivered, 1500);
  assert.equal(study.profitPerDelivered, 1400);
  assert.equal(study.deliveredPerDay, 8);
  assert.equal(study.profitPerDay, 11200);
  assert.equal(study.profitPerMonth, 336000);
  assert.equal(study.viable, true);
});

test("product study flags a losing product and its break-even ad cost", () => {
  const study = simulateProductStudy({
    price: 3000,
    productCost: 2000,
    deliveryPaid: 900,
    adCostPerConfirmed: 800,
    deliveryRate: 50,
    ordersPerDay: 10,
  });
  assert.equal(study.breakEvenPerConfirmed, 50); // (3000−2000−900) × 0.5
  assert.equal(study.viable, false);
});