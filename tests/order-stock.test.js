import test from "node:test";
import assert from "node:assert/strict";
import { validateOrderStock } from "../src/lib/order-stock.js";

const products = [{ id: "p1", store_id: "s1", name: "T-shirt", stock_quantity: 8 }];
const variants = [
  { id: "v1", store_id: "s1", product_id: "p1", size: "M", stock_quantity: 5 },
  { id: "v2", store_id: "s1", product_id: "p1", size: "L", stock_quantity: 3 },
];

test("accepts order quantities within product and variant balances", () => {
  const result = validateOrderStock({
    storeId: "s1",
    products,
    variants,
    items: [
      { product_id: "p1", variant_id: "v1", quantity: 2 },
      { product_id: "p1", variant_id: "v2", quantity: 1 },
    ],
  });
  assert.equal(result.productTotals.get("p1"), 3);
  assert.equal(result.variantTotals.get("v1"), 2);
});

test("aggregates duplicate lines before checking stock", () => {
  assert.throws(() => validateOrderStock({
    storeId: "s1",
    products,
    variants,
    items: [
      { product_id: "p1", variant_id: "v1", quantity: 3 },
      { product_id: "p1", variant_id: "v1", quantity: 3 },
    ],
  }), /المخزون غير كافٍ/);
});

test("rejects aggregate product stock shortages even when each variant has stock", () => {
  assert.throws(() => validateOrderStock({
    storeId: "s1",
    products: [{ ...products[0], stock_quantity: 2 }],
    variants,
    items: [{ product_id: "p1", variant_id: "v1", quantity: 3 }],
  }), /المخزون غير كافٍ/);
});

test("rejects cross-store products and mismatched variants", () => {
  assert.throws(() => validateOrderStock({
    storeId: "s2", products, variants,
    items: [{ product_id: "p1", quantity: 1 }],
  }), /لم يعد متاحاً/);
  assert.throws(() => validateOrderStock({
    storeId: "s1", products, variants: [{ id: "v2", store_id: "s2", product_id: "p1", stock_quantity: 3 }],
    items: [{ product_id: "p1", variant_id: "v2", quantity: 1 }],
  }), /لم يعد صالحاً/);
});

test("a product with stock tracking off sells without a balance check", () => {
  const untracked = [{ ...products[0], stock_quantity: 0, track_inventory: false }];
  const result = validateOrderStock({
    storeId: "s1",
    products: untracked,
    variants,
    items: [
      { product_id: "p1", variant_id: "v1", quantity: 9 },
      { product_id: "p1", variant_id: "v2", quantity: 4 },
    ],
  });
  assert.equal(result.productTotals.size, 0);
  assert.equal(result.variantTotals.size, 0);
});

test("tracking off on one product does not exempt the others", () => {
  const mixed = [
    { ...products[0], stock_quantity: 0, track_inventory: false },
    { id: "p2", store_id: "s1", name: "Mug", stock_quantity: 1 },
  ];
  assert.throws(() => validateOrderStock({
    storeId: "s1",
    products: mixed,
    variants: [],
    items: [
      { product_id: "p1", quantity: 5 },
      { product_id: "p2", quantity: 2 },
    ],
  }), /المخزون غير كافٍ/);
});

test("rejects zero, fractional and invalid quantities", () => {
  for (const quantity of [0, -1, 1.5, NaN]) {
    assert.throws(() => validateOrderStock({
      storeId: "s1", products, variants,
      items: [{ product_id: "p1", quantity }],
    }), /كمية/);
  }
});