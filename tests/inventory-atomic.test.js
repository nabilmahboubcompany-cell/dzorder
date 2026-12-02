import test from "node:test";
import assert from "node:assert/strict";
import {
  StockError,
  aggregateLines,
  deductOrderStock,
  inventoryTrackingEnabled,
  releaseSoldCount,
  restoreOrderStock,
  salesTotalsByProduct,
} from "../src/lib/inventory-ledger.server.js";

/**
 * A faithful in-memory model of the persistence layer this app runs on:
 * `updateMany(filter, update)` is ONE atomic single-document operation that
 * reports `updated: 0 | 1`, exactly like the real database (verified live:
 * 10 parallel guarded decrements against a balance of 3 → 3 wins, 7 losses,
 * final balance 0).
 *
 * The model is used for the deterministic suite; the live concurrency proof
 * against the real database is run separately.
 */
function createDb({ products = [], variants = [], orders = [] } = {}) {
  const tables = {
    Product: new Map(products.map((row) => [row.id, { ...row }])),
    ProductVariant: new Map(variants.map((row) => [row.id, { ...row }])),
    Order: new Map(orders.map((row) => [row.id, { ...row }])),
  };
  const movements = [];
  const state = { writes: 0, failAt: 0 };

  const matches = (doc, filter) =>
    Object.entries(filter).every(([key, value]) => {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        if ("$gte" in value) return Number(doc[key] ?? 0) >= value.$gte;
        if ("$lt" in value) return Number(doc[key] ?? 0) < value.$lt;
        if ("$ne" in value) return (doc[key] ?? null) !== value.$ne;
        throw new Error(`unsupported operator: ${key}`);
      }
      return doc[key] === value;
    });

  const apply = (doc, update) => {
    if (update.$inc) {
      for (const [key, amount] of Object.entries(update.$inc)) doc[key] = Number(doc[key] || 0) + amount;
    }
    if (update.$set) Object.assign(doc, update.$set);
  };

  const collection = (name) => ({
    get: async (id) => {
      const doc = tables[name].get(id);
      if (!doc) throw new Error("not found");
      return { ...doc };
    },
    updateMany: async (filter, update) => {
      state.writes += 1;
      if (state.failAt && state.writes === state.failAt) throw new Error("simulated infrastructure failure");
      let updated = 0;
      for (const doc of tables[name].values()) {
        if (matches(doc, filter)) {
          apply(doc, update);
          updated += 1;
        }
      }
      return { success: true, updated, has_more: false };
    },
  });

  return {
    state,
    tables,
    movements,
    Product: collection("Product"),
    ProductVariant: collection("ProductVariant"),
    Order: collection("Order"),
    InventoryMovement: {
      bulkCreate: async (rows) => {
        state.writes += 1;
        if (state.failAt && state.writes === state.failAt) throw new Error("simulated infrastructure failure");
        rows.forEach((row) => movements.push({ ...row }));
        return rows.map((row) => ({ ...row }));
      },
    },
  };
}

const STORE = { id: "s1", inventory_tracking_enabled: true };
const product = (id, stock, extra = {}) => ({ id, store_id: "s1", name: `P-${id}`, stock_quantity: stock, ...extra });
const order = (id, extra = {}) => ({
  id,
  store_id: "s1",
  order_number: `DZ-${id}`,
  status: "new",
  stock_deducted: false,
  ...extra,
});
const item = (productId, quantity, extra = {}) => ({
  product_id: productId,
  quantity,
  product_name: `P-${productId}`,
  ...extra,
});

test("1. normal deduction: one guarded decrement and one audited movement", async () => {
  const db = createDb({ products: [product("p1", 10)], orders: [order("o1")] });
  const result = await deductOrderStock({
    db,
    order: db.tables.Order.get("o1"),
    items: [item("p1", 3)],
    store: STORE,
    actorName: "sara",
  });

  assert.equal(result.applied, true);
  assert.equal(db.tables.Product.get("p1").stock_quantity, 7);
  assert.equal(db.tables.Order.get("o1").stock_deducted, true);
  assert.equal(db.movements.length, 1);
  const movement = db.movements[0];
  assert.equal(movement.type, "out");
  assert.equal(movement.quantity, 3);
  assert.equal(movement.store_id, "s1");
  assert.equal(movement.order_id, "o1");
  assert.equal(movement.product_id, "p1");
  assert.equal(movement.source_event, "order_confirmed");
  assert.equal(movement.idempotency_key, "deduct:o1:p1:base");
  assert.equal(movement.stock_before, 10);
  assert.equal(movement.stock_after, 7);
  assert.equal(movement.created_by_name, "sara");
});

test("2. insufficient stock: explicit error, no write, claim released", async () => {
  const db = createDb({ products: [product("p1", 2)], orders: [order("o1")] });
  await assert.rejects(
    () => deductOrderStock({ db, order: db.tables.Order.get("o1"), items: [item("p1", 3)], store: STORE }),
    (error) => {
      assert.ok(error instanceof StockError);
      assert.equal(error.code, "INSUFFICIENT_STOCK");
      assert.match(error.message, /المخزون غير كافٍ/);
      return true;
    },
  );
  assert.equal(db.tables.Product.get("p1").stock_quantity, 2);
  assert.equal(db.tables.Order.get("o1").stock_deducted, false);
  assert.equal(db.movements.length, 0);
});

test("3. two simultaneous confirmations competing for the final unit", async () => {
  const db = createDb({ products: [product("p1", 1)], orders: [order("o1"), order("o2")] });
  const results = await Promise.allSettled([
    deductOrderStock({ db, order: db.tables.Order.get("o1"), items: [item("p1", 1)], store: STORE }),
    deductOrderStock({ db, order: db.tables.Order.get("o2"), items: [item("p1", 1)], store: STORE }),
  ]);

  const won = results.filter((entry) => entry.status === "fulfilled");
  const lost = results.filter((entry) => entry.status === "rejected");
  assert.equal(won.length, 1);
  assert.equal(lost.length, 1);
  assert.equal(lost[0].reason.code, "INSUFFICIENT_STOCK");
  assert.equal(db.tables.Product.get("p1").stock_quantity, 0);
  assert.equal(db.movements.length, 1);
  const deducted = [...db.tables.Order.values()].filter((row) => row.stock_deducted === true);
  assert.equal(deducted.length, 1);
});

test("4. repeated confirmation of the same order deducts once", async () => {
  const db = createDb({ products: [product("p1", 10)], orders: [order("o1")] });
  const target = db.tables.Order.get("o1");
  await deductOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE });
  const second = await deductOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE });
  const parallel = await Promise.all([
    deductOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE }),
    deductOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE }),
  ]);

  assert.equal(second.applied, false);
  assert.equal(second.reason, "already_deducted");
  assert.ok(parallel.every((entry) => entry.applied === false));
  assert.equal(db.tables.Product.get("p1").stock_quantity, 7);
  assert.equal(db.movements.length, 1);
});

test("5. repeated restoration restores once", async () => {
  const db = createDb({ products: [product("p1", 10)], orders: [order("o1")] });
  const target = db.tables.Order.get("o1");
  await deductOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE });
  const first = await restoreOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE });
  const second = await restoreOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE });
  const parallel = await Promise.all([
    restoreOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE }),
    restoreOrderStock({ db, order: target, items: [item("p1", 3)], store: STORE }),
  ]);

  assert.equal(first.applied, true);
  assert.equal(second.applied, false);
  assert.equal(second.reason, "not_deducted");
  assert.ok(parallel.every((entry) => entry.applied === false));
  assert.equal(db.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(db.movements.filter((row) => row.type === "restore").length, 1);
});

test("6. cancellation before deduction changes nothing", async () => {
  const db = createDb({ products: [product("p1", 10)], orders: [order("o1")] });
  const result = await restoreOrderStock({
    db,
    order: db.tables.Order.get("o1"),
    items: [item("p1", 2)],
    store: STORE,
  });
  assert.equal(result.applied, false);
  assert.equal(result.reason, "not_deducted");
  assert.equal(db.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(db.movements.length, 0);
});

test("7. cancellation after deduction restores exactly the deducted quantity", async () => {
  const db = createDb({ products: [product("p1", 10)], orders: [order("o1")] });
  const target = db.tables.Order.get("o1");
  await deductOrderStock({ db, order: target, items: [item("p1", 4)], store: STORE });
  await restoreOrderStock({ db, order: target, items: [item("p1", 4)], store: STORE });

  assert.equal(db.tables.Product.get("p1").stock_quantity, 10);
  assert.equal(db.tables.Order.get("o1").stock_deducted, false);
  assert.deepEqual(
    db.movements.map((row) => row.type),
    ["out", "restore"],
  );
  assert.equal(db.movements[1].idempotency_key, "restore:o1:p1:base");
});

test("8. failure during the inventory operation compensates every earlier line", async () => {
  const db = createDb({
    products: [product("p1", 5), product("p2", 1)],
    orders: [order("o1")],
  });
  await assert.rejects(
    () =>
      deductOrderStock({
        db,
        order: db.tables.Order.get("o1"),
        items: [item("p1", 2), item("p2", 3)],
        store: STORE,
      }),
    (error) => error.code === "INSUFFICIENT_STOCK",
  );
  assert.equal(db.tables.Product.get("p1").stock_quantity, 5, "first line must be compensated");
  assert.equal(db.tables.Product.get("p2").stock_quantity, 1);
  assert.equal(db.tables.Order.get("o1").stock_deducted, false, "claim must be released");
  assert.equal(db.movements.length, 0, "no movement is recorded for an aborted deduction");
});

test("8b. an infrastructure failure mid-deduction is also compensated", async () => {
  const db = createDb({ products: [product("p1", 5), product("p2", 5)], orders: [order("o1")] });
  db.state.failAt = 3; // claim(1) + p1(2) + p2(3) -> the second line write throws
  await assert.rejects(
    () => deductOrderStock({ db, order: db.tables.Order.get("o1"), items: [item("p1", 1), item("p2", 1)], store: STORE }),
    /simulated infrastructure failure/,
  );
  assert.equal(db.tables.Product.get("p1").stock_quantity, 5);
  assert.equal(db.tables.Product.get("p2").stock_quantity, 5);
  assert.equal(db.movements.length, 0);
});

test("9. a duplicate webhook or retry event cannot deduct twice", async () => {
  const db = createDb({ products: [product("p1", 6)], orders: [order("o1")] });
  const target = db.tables.Order.get("o1");
  const attempts = [
    await deductOrderStock({ db, order: target, items: [item("p1", 2)], store: STORE }),
    await deductOrderStock({ db, order: target, items: [item("p1", 2)], store: STORE }),
    ...(await Promise.all([
      deductOrderStock({ db, order: target, items: [item("p1", 2)], store: STORE }),
      deductOrderStock({ db, order: target, items: [item("p1", 2)], store: STORE }),
    ])),
  ];
  assert.equal(attempts.filter((entry) => entry.applied).length, 1);
  assert.equal(db.tables.Product.get("p1").stock_quantity, 4);
  assert.equal(db.movements.length, 1);
});

test("10. store isolation: an order cannot touch another store's stock", async () => {
  const db = createDb({
    products: [product("p1", 4, { store_id: "s2" })],
    orders: [order("o1", { store_id: "s1" })],
  });
  await assert.rejects(
    () => deductOrderStock({ db, order: db.tables.Order.get("o1"), items: [item("p1", 1)], store: STORE }),
    (error) => error.code === "INSUFFICIENT_STOCK",
  );
  assert.equal(db.tables.Product.get("p1").stock_quantity, 4);
  assert.equal(db.movements.length, 0);
});

test("11. tracking disabled: no deduction, no rejection, no movement", async () => {
  const db = createDb({ products: [product("p1", 0)], orders: [order("o1")] });
  const store = { id: "s1", inventory_tracking_enabled: false };
  const result = await deductOrderStock({
    db,
    order: db.tables.Order.get("o1"),
    items: [item("p1", 5)],
    store,
  });
  assert.equal(result.applied, false);
  assert.equal(result.reason, "tracking_disabled");
  assert.equal(db.tables.Product.get("p1").stock_quantity, 0);
  assert.equal(db.movements.length, 0);
  assert.equal(inventoryTrackingEnabled(store), false);
  assert.equal(inventoryTrackingEnabled({}), true);
});

test("12. duplicate order lines are merged before the guard (no bypass)", async () => {
  const db = createDb({ products: [product("p1", 2)], orders: [order("o1")] });
  const lines = aggregateLines([item("p1", 1), item("p1", 2)]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 3);
  await assert.rejects(
    () =>
      deductOrderStock({
        db,
        order: db.tables.Order.get("o1"),
        items: [item("p1", 1), item("p1", 2)],
        store: STORE,
      }),
    (error) => error.code === "INSUFFICIENT_STOCK",
  );
  assert.equal(db.tables.Product.get("p1").stock_quantity, 2);
});

test("13. variant line decrements the variant and keeps the aggregate non-negative", async () => {
  const db = createDb({
    products: [product("p1", 0, { has_variants: true })],
    variants: [{ id: "v1", store_id: "s1", product_id: "p1", stock_quantity: 3, size: "M" }],
    orders: [order("o1")],
  });
  const result = await deductOrderStock({
    db,
    order: db.tables.Order.get("o1"),
    items: [item("p1", 2, { variant_id: "v1", variant_label: "M" })],
    store: STORE,
  });
  assert.equal(result.applied, true);
  assert.equal(db.tables.ProductVariant.get("v1").stock_quantity, 1);
  assert.equal(db.tables.Product.get("p1").stock_quantity, 0, "aggregate never goes negative");
  assert.equal(db.movements[0].variant_id, "v1");
  assert.equal(db.movements[0].idempotency_key, "deduct:o1:p1:v1");
});