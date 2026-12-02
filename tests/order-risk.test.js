import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./alias-hook.mjs", import.meta.url);

const { buildOrderRisk } = await import("../src/lib/order-risk.js");

const order = (id, phone, status = "new", extra = {}) => ({
  id,
  phone,
  status,
  order_number: `DZ-${id}`,
  created_date: "2026-11-20T09:00:00.000Z",
  ...extra,
});

const item = (orderId, productId) => ({ order_id: orderId, product_id: productId });

test("risk 1. a blocked phone is flagged with its reason", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "+213 550 11 22 33")],
    orders: [],
    items: [],
    blocked: [{ phone: "0550112233", reason: "لم يستلم طلبين", customer_name: "زبون" }],
  });
  assert.equal(risks.o1.blocked.reason, "لم يستلم طلبين");
  assert.equal(risks.o1.duplicate, null);
});

test("risk 2. the same phone with a shared product is a duplicate", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "0550112233")],
    orders: [order("o1", "0550112233"), order("o0", "0550112233", "confirmed")],
    items: [item("o1", "p1"), item("o1", "p2"), item("o0", "p2")],
    blocked: [],
  });
  assert.equal(risks.o1.duplicate.id, "o0");
  assert.equal(risks.o1.duplicate.order_number, "DZ-o0");
  assert.equal(risks.o1.duplicate.status, "confirmed");
});

test("risk 3. the same phone with different products is not a duplicate", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "0550112233")],
    orders: [order("o1", "0550112233"), order("o0", "0550112233", "delivered")],
    items: [item("o1", "p1"), item("o0", "p9")],
    blocked: [],
  });
  assert.equal(risks.o1.duplicate, null);
});

test("risk 4. cancelled, refused and returned orders never count as duplicates", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "0550112233")],
    orders: [
      order("o1", "0550112233"),
      order("o2", "0550112233", "cancelled"),
      order("o3", "0550112233", "refused"),
      order("o4", "0550112233", "returned"),
    ],
    items: [item("o1", "p1"), item("o2", "p1"), item("o3", "p1"), item("o4", "p1")],
    blocked: [],
  });
  assert.equal(risks.o1.duplicate, null);
});

test("risk 5. two orders already in the queue can flag each other", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "0550112233"), order("o2", "0550112233")],
    orders: [order("o1", "0550112233"), order("o2", "0550112233")],
    items: [item("o1", "p1"), item("o2", "p1")],
    blocked: [],
  });
  assert.equal(risks.o1.duplicate.id, "o2");
  assert.equal(risks.o2.duplicate.id, "o1");
});

test("risk 6. another customer's order never leaks in", () => {
  const risks = buildOrderRisk({
    queue: [order("o1", "0550112233")],
    orders: [order("o1", "0550112233"), order("o0", "0660998877", "new")],
    items: [item("o1", "p1"), item("o0", "p1")],
    blocked: [{ phone: "0660998877", reason: "احتيال" }],
  });
  assert.equal(risks.o1.duplicate, null);
  assert.equal(risks.o1.blocked, null);
});