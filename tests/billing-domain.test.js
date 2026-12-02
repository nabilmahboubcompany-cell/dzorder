import test from "node:test";
import assert from "node:assert/strict";
import { addCalendarMonths, getBillingQuote, getRenewalBase } from "../src/lib/billing-domain.js";

test("monthly billing quote charges one month", () => {
  assert.deepEqual(getBillingQuote({ price_monthly: 1500, price_yearly: 15000 }, "monthly"), {
    billing_cycle: "monthly", period_months: 1, amount: 1500,
  });
});

test("annual billing quote charges the configured annual price for 12 months", () => {
  assert.deepEqual(getBillingQuote({ price_monthly: 1500, price_yearly: 15000 }, "yearly"), {
    billing_cycle: "yearly", period_months: 12, amount: 15000,
  });
});

test("annual billing refuses plans without an annual price", () => {
  assert.throws(() => getBillingQuote({ price_monthly: 1500, price_yearly: 0 }, "yearly"), /غير مهيّأ/);
});

test("calendar month addition clamps the final day instead of skipping a month", () => {
  assert.equal(addCalendarMonths("2026-01-31T12:00:00.000Z", 1).toISOString(), "2026-02-28T12:00:00.000Z");
  assert.equal(addCalendarMonths("2028-01-31T12:00:00.000Z", 1).toISOString(), "2028-02-29T12:00:00.000Z");
});

test("renewals preserve remaining paid time", () => {
  const now = new Date("2026-11-20T00:00:00.000Z");
  const currentEnd = new Date("2026-12-20T00:00:00.000Z");
  assert.equal(getRenewalBase(now, currentEnd, true).toISOString(), currentEnd.toISOString());
  assert.equal(getRenewalBase(now, currentEnd, false).toISOString(), now.toISOString());
});
