import test from "node:test";
import assert from "node:assert/strict";
import { convertToDzd, pickRateForDate, spendInDzd } from "../src/lib/fx.js";

const rates = [
  { currency: "USD", rate: 130, effective_from: "2026-01-01" },
  { currency: "USD", rate: 145, effective_from: "2026-10-01" },
  { currency: "EUR", rate: 155, effective_from: "2026-09-01" },
];

test("a rate applies from its effective date onwards", () => {
  assert.equal(pickRateForDate(rates, "USD", "2026-09-30").rate, 130);
  assert.equal(pickRateForDate(rates, "USD", "2026-10-01").rate, 145);
  assert.equal(pickRateForDate(rates, "USD", "2026-11-21").rate, 145);
});

test("a spend before the first effective date has no rate", () => {
  assert.equal(pickRateForDate(rates, "USD", "2025-12-31"), null);
});

test("DZD needs no conversion", () => {
  assert.deepEqual(convertToDzd({ amount: 5000, currency: "DZD", date: "2026-11-21", rates }), {
    amount_dzd: 5000,
    rate: 1,
    missing: false,
  });
});

test("foreign spend converts at the rate of its own day", () => {
  const early = convertToDzd({ amount: 100, currency: "USD", date: "2026-09-15", rates });
  const late = convertToDzd({ amount: 100, currency: "USD", date: "2026-11-05", rates });
  assert.equal(early.amount_dzd, 13000);
  assert.equal(late.amount_dzd, 14500);
});

test("a missing rate is reported instead of silently converting to zero dinars", () => {
  const result = convertToDzd({ amount: 100, currency: "EUR", date: "2026-01-10", rates });
  assert.equal(result.missing, true);
  assert.equal(result.amount_dzd, 0);
});

test("stored DZD value wins so history never changes when a rate is edited later", () => {
  assert.equal(spendInDzd({ amount: 100, currency: "USD", amount_dzd: 13000, spend_date: "2026-11-01" }, rates), 13000);
  assert.equal(spendInDzd({ amount: 100, currency: "USD", spend_date: "2026-11-01" }, rates), 14500);
  assert.equal(spendInDzd({ amount: 7000, currency: "DZD" }, rates), 7000);
});