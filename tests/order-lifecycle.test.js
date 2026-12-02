import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./alias-hook.mjs", import.meta.url);

/**
 * End-to-end order lifecycle through the REAL server module that the seller
 * dashboard and the public store both call (`applyOrderStatus`), against an
 * in-memory model of the persistence layer.
 *
 * The point of this file: the earlier suites test the inventory ledger in
 * isolation. This one proves the whole chain still holds together — status
 * transition, stock deduction, sales counter, history, shipment, ledger and
 * refund — and that no step can run twice.
 */
const { applyOrderStatus } = await import("../src/lib/order-status.server.js");

const COLLECTIONS = [
  "Store",
  "Product",
  "ProductVariant",
  "Order",
  "OrderItem",
  "OrderStatusHistory",
  "Shipment",
  "LedgerEntry",
  "Notification",
  "AutomationRule",
  "CampaignRecipient",
  "InventoryMovement",
];

function createDb(seed = {}) {
  let seq = 0;
  const tables = Object.fromEntries(COLLECTIONS.map((name) => [name, new Map()]));
  for (const [name, rows] of Object.entries(seed)) {
    for (const row of rows) tables[name].set(row.id, { ...row });
  }

  const matches = (doc, filter = {}) =>
    Object.entries(filter).every(([key, value]) => {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        if ("$in" in value) return value.$in.includes(doc[key]);
        if ("$ne" in value) return (doc[key] ?? null) !== value.$ne;
        if ("$gte" in value) return Number(doc[key] ?? 0) >= value.$gte;
        if ("$lt" in value) return Number(doc[key] ?? 0) < value.$lt;
        throw new Error(`unsupported operator: ${key}`);
      }
      return (doc[key] ?? null) === (value ?? null);
    });

  const applyUpdate = (doc, update) => {
    if (update.$inc) {
      for (const [key, amount] of Object.entries(update.$inc)) doc[key] = Number(doc[key] || 0) + amount;
    }
    if (update.$set) Object.assign(doc, update.$set);
    if (!update.$inc && !update.$set) Object.assign(doc, update);
  };

  const insert = (name, data) => {
    const doc = { id: `${name}-${++seq}`, ...data };
    tables[name].set(doc.id, doc);
    return { ...doc };
  };

  const collection = (name) => {
    const table = tables[name];
    return {
      get: async (id) => {
        const doc = table.get(id);
        if (!doc) throw Object.assign(new Error("not found"), { status: 404 });
        return { ...doc };
      },
      create: async (data) => insert(name, data),
      bulkCreate: async (rows) => rows.map((row) => insert(name, row)),
      update: async (id, patch) => {
        const doc = table.get(id);
        if (!doc) throw Object.assign(new Error("not found"), { status: 404 });
        Object.assign(doc, patch);
        return { ...doc };
      },
      updateMany: async (filter, update) => {
        let updated = 0;
        for (const doc of table.values()) {
          if (matches(doc, filter)) {
            applyUpdate(doc, update);
            updated += 1;
          }
        }
        return { success: true, updated, has_more: false };
      },
      filter: async (filter = {}, options = {}) => {
        const rows = [...table.values()].filter((doc) => matches(doc, filter)).map((doc) => ({ ...doc }));
        return options && options.limit ? rows.slice(0, options.limit) : rows;
      },
      deleteMany: async (filter) => {
        const doomed = [...table.values()].filter((doc) => matches(doc, filter));
        doomed.forEach((doc) => table.delete(doc.id));
        return { success: true, deleted: doomed.length };
      },
    };
  };

  const db = Object.fromEntries(COLLECTIONS.map((name) => [name, collection(name)]));
  return { db, tables, base44: { asServiceRole: { entities: db } } };
}

const ADMIN = { role: "admin", full_name: "مدير الاختبار" };

const store = (extra = {}) => ({
  id: "s1",
  name: "متجر الاختبار",
  inventory_tracking_enabled: true,
  ...extra,
});

const order = (extra = {}) => ({
  id: "o1",
  store_id: "s1",
  order_number: "DZ-1001",
  status: "new",
  payment_method: "cod",
  customer_name: "زبون الاختبار",
  phone: "0550000000",
  subtotal: 5000,
  total: 5000,
  delivery_fee: 500,
  cost_total: 2000,
  items_count: 4,
  stock_deducted: false,
  sold_count_counted: true,
  sold_count_released: false,
  ...extra,
});

const line = (id, productId, quantity, price) => ({
  id,
  store_id: "s1",
  order_id: "o1",
  product_id: productId,
  product_name: `منتج ${productId}`,
  quantity,
  unit_price: price,
  line_total: price * quantity,
});

const step = (ctx, status, note) =>
  applyOrderStatus({ base44: ctx.base44, user: ADMIN, order_id: "o1", status, note });

test("lifecycle 1. new → confirmed → shipped → delivered → returned, every step exactly once", async () => {
  const ctx = createDb({
    Store: [store()],
    Product: [
      { id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 10, sold_count: 3 },
      { id: "p2", store_id: "s1", name: "منتج p2", price: 2000, stock_quantity: 4, sold_count: 1 },
    ],
    Order: [order({ delivery_company_id: "c1", delivery_company_name: "شركة التوصيل" })],
    OrderItem: [line("i1", "p1", 3, 1000), line("i2", "p2", 1, 2000)],
    AutomationRule: [
      { id: "r1", store_id: "s1", name: "شكر", trigger: "order_delivered", is_active: true, channel: "whatsapp", body: "شكراً {name}", delay_hours: 0 },
    ],
  });

  // 1) confirmation reserves the stock of every line.
  await step(ctx, "confirmed");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 7);
  assert.equal(ctx.tables.Product.get("p2").stock_quantity, 3);
  assert.equal(ctx.tables.Order.get("o1").stock_deducted, true);
  assert.ok(ctx.tables.Order.get("o1").confirmed_at, "confirmed_at is stamped");
  assert.equal(ctx.tables.InventoryMovement.size, 2, "one audited movement per line");
  assert.equal(ctx.tables.OrderStatusHistory.size, 1);

  // 2) a repeated confirmation changes nothing.
  await step(ctx, "confirmed");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 7);
  assert.equal(ctx.tables.InventoryMovement.size, 2);

  // 3) shipping opens exactly one shipment carrying the COD amount.
  await step(ctx, "shipped");
  const shipments = [...ctx.tables.Shipment.values()];
  assert.equal(shipments.length, 1);
  assert.equal(shipments[0].status, "shipped");
  assert.equal(shipments[0].cod_amount, 5000);
  assert.ok(ctx.tables.Order.get("o1").shipped_at);

  // 4) delivery writes the revenue once, the product cost once, and queues the automation.
  await step(ctx, "delivered");
  const ledger = [...ctx.tables.LedgerEntry.values()];
  assert.equal(ledger.filter((row) => row.category === "order_revenue").length, 1);
  const revenue = ledger.find((row) => row.category === "order_revenue");
  assert.equal(revenue.amount, 5000);
  assert.equal(revenue.settled, false, "COD money is not collected yet");
  assert.equal(ledger.filter((row) => row.category === "product_cost").length, 1);
  assert.equal(ctx.tables.Notification.size, 1);
  assert.equal(ctx.tables.CampaignRecipient.size, 1, "delivery automation is queued");
  assert.equal(ctx.tables.Shipment.get(shipments[0].id).status, "delivered");
  assert.ok(ctx.tables.Order.get("o1").delivered_at);

  // 5) returning a delivered order gives back stock, counter, money — once.
  await step(ctx, "returned", "الزبون رفض الطلب");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(ctx.tables.Product.get("p2").stock_quantity, 4);
  assert.equal(ctx.tables.Product.get("p1").sold_count, 0);
  assert.equal(ctx.tables.Product.get("p2").sold_count, 0);
  const returnedOrder = ctx.tables.Order.get("o1");
  assert.equal(returnedOrder.sold_count_released, true);
  assert.equal(returnedOrder.stock_deducted, false);
  assert.equal(ctx.tables.InventoryMovement.size, 4, "2 deductions + 2 restorations");
  assert.equal(ledger.length, 2, "revenue, cost and refund only");
  assert.equal([...ctx.tables.LedgerEntry.values()].filter((row) => row.category === "refund").length, 1);
  assert.equal(ctx.tables.Shipment.get(shipments[0].id).status, "returned");
  assert.equal(ctx.tables.OrderStatusHistory.size, 4);
});

test("lifecycle 2. two parallel cancellations restore stock and counter once", async () => {
  const ctx = createDb({
    Store: [store()],
    Product: [{ id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 10, sold_count: 2 }],
    Order: [order()],
    OrderItem: [line("i1", "p1", 2, 1000)],
  });

  await step(ctx, "confirmed");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 8);

  const results = await Promise.allSettled([
    step(ctx, "cancelled", "إلغاء"),
    step(ctx, "cancelled", "إلغاء"),
  ]);
  assert.ok(results.every((entry) => entry.status === "fulfilled"));

  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 10, "restored exactly once");
  assert.equal(ctx.tables.Product.get("p1").sold_count, 0, "counter released exactly once");
  assert.equal([...ctx.tables.InventoryMovement.values()].filter((row) => row.type === "restore").length, 1);
  assert.equal(ctx.tables.Order.get("o1").sold_count_released, true);

  await step(ctx, "cancelled", "إلغاء مرة أخرى");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(ctx.tables.Product.get("p1").sold_count, 0);
});

test("lifecycle 3. a store without inventory tracking never touches stock, but still releases the counter", async () => {
  const ctx = createDb({
    Store: [store({ inventory_tracking_enabled: false })],
    Product: [{ id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 0, sold_count: 2 }],
    Order: [order()],
    OrderItem: [line("i1", "p1", 2, 1000)],
  });

  await step(ctx, "confirmed");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 0, "no deduction without tracking");
  assert.equal(ctx.tables.InventoryMovement.size, 0);

  await step(ctx, "cancelled", "إلغاء");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 0);
  assert.equal(ctx.tables.Product.get("p1").sold_count, 0, "the sales counter is still corrected");
});

test("lifecycle 4. an order imported from a sales channel does not change the counter", async () => {
  const ctx = createDb({
    Store: [store()],
    Product: [{ id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 10, sold_count: 0 }],
    Order: [order({ sold_count_counted: false, source: "store" })],
    OrderItem: [line("i1", "p1", 2, 1000)],
  });

  await step(ctx, "confirmed");
  await step(ctx, "cancelled", "إلغاء");
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(ctx.tables.Product.get("p1").sold_count, 0, "an uncounted order is never subtracted");
  assert.equal(ctx.tables.Order.get("o1").sold_count_released, false);
});

test("lifecycle 5. confirmation is refused when stock is short, and nothing is written", async () => {
  const ctx = createDb({
    Store: [store()],
    Product: [{ id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 1, sold_count: 3 }],
    Order: [order()],
    OrderItem: [line("i1", "p1", 3, 1000)],
  });

  await assert.rejects(() => step(ctx, "confirmed"), /المخزون غير كافٍ/);
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 1);
  assert.equal(ctx.tables.Order.get("o1").status, "new");
  assert.equal(ctx.tables.Order.get("o1").stock_deducted, false);
  assert.equal(ctx.tables.InventoryMovement.size, 0);
  assert.equal(ctx.tables.OrderStatusHistory.size, 0);
});

test("lifecycle 6. an impossible transition is rejected before any write", async () => {
  const ctx = createDb({
    Store: [store()],
    Product: [{ id: "p1", store_id: "s1", name: "منتج p1", price: 1000, stock_quantity: 10, sold_count: 0 }],
    Order: [order()],
    OrderItem: [line("i1", "p1", 1, 1000)],
  });

  await assert.rejects(() => step(ctx, "delivered"), /لا يمكن الانتقال/);
  assert.equal(ctx.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(ctx.tables.LedgerEntry.size, 0);
});