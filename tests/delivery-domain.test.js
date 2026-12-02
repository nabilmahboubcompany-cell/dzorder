import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDriverSettlement,
  collectedAmount,
  isShipmentTransferComplete,
  mapShipmentStatusToOrderStatus,
  shipmentOutstanding,
} from "../src/lib/delivery-domain.js";

test("calculates outstanding from actual collected amount, not original COD", () => {
  const shipment = { cod_amount: 2500, collected_amount: 2300, transferred_amount: 700 };
  assert.equal(collectedAmount(shipment), 2300);
  assert.equal(shipmentOutstanding(shipment), 1600);
});

test("does not treat an explicit zero collection as missing", () => {
  assert.equal(collectedAmount({ cod_amount: 2500, collected_amount: 0 }), 0);
  assert.equal(shipmentOutstanding({ cod_amount: 2500, collected_amount: 0, transferred_amount: 0 }), 0);
});

test("transfer completion is based on remaining balance", () => {
  assert.equal(isShipmentTransferComplete({ cod_amount: 1000, collected_amount: 1000, transferred_amount: 1000 }), true);
  assert.equal(isShipmentTransferComplete({ cod_amount: 1000, collected_amount: 1000, transferred_amount: 400 }), false);
});

test("maps shipment statuses to the corresponding order lifecycle states", () => {
  assert.equal(mapShipmentStatusToOrderStatus("shipped"), "shipped");
  assert.equal(mapShipmentStatusToOrderStatus("delivered"), "delivered");
  assert.equal(mapShipmentStatusToOrderStatus("returned"), "returned");
  assert.equal(mapShipmentStatusToOrderStatus("pending"), null);
});

test("settlement uses only the outstanding amount and charges commission once", () => {
  const result = calculateDriverSettlement([
    { id: "a", cod_amount: 2000, collected_amount: 2000, transferred_amount: 500, driver_commission: 100, delivery_fee: 150 },
    { id: "b", cod_amount: 1500, collected_amount: 1500, transferred_amount: 0, driver_commission: 80, delivery_fee: 100 },
  ], ["a"]);
  assert.equal(result.ordersCount, 2);
  assert.equal(result.codCollected, 3000);
  assert.equal(result.commissionTotal, 80);
  assert.equal(result.deliveryFees, 250);
  assert.equal(result.netAmount, 2920);
  assert.equal(result.shipments[0].commission_due, 0);
});

test("fully transferred shipments are excluded from settlement", () => {
  const result = calculateDriverSettlement([
    { id: "a", cod_amount: 1000, collected_amount: 1000, transferred_amount: 1000, driver_commission: 100 },
    { id: "b", cod_amount: 800, collected_amount: 800, transferred_amount: 200, driver_commission: 50 },
  ]);
  assert.deepEqual(result.shipments.map((item) => item.id), ["b"]);
  assert.equal(result.codCollected, 600);
  assert.equal(result.commissionTotal, 50);
});
