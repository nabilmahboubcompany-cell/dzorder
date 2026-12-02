import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./alias-hook.mjs", import.meta.url);

const { normalizeCarrierStatus } = await import("../src/lib/carriers/providers.js");
const { mapShipmentStatusToOrderStatus } = await import("../src/lib/delivery-domain.js");
const { carrierAdapter } = await import("../src/lib/carriers/adapters.server.js");

const withFetch = async (handler, run) => {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const parcel = {
  order_number: "ORD-1",
  customer_name: "أمين بلقاسم",
  phone: "0550112233",
  address: "حي النصر",
  wilaya_name: "الجزائر",
  commune: "باب الوادي",
  delivery_type: "home",
  cod_amount: 4500,
  product_list: "قميص ×1",
};

test("courier wording in FR, EN and AR maps to one canonical state", () => {
  assert.equal(normalizeCarrierStatus("Livré"), "delivered");
  assert.equal(normalizeCarrierStatus("En cours de livraison"), "out_for_delivery");
  assert.equal(normalizeCarrierStatus("Transfert"), "in_transit");
  assert.equal(normalizeCarrierStatus("Retourné"), "returned");
  assert.equal(normalizeCarrierStatus("Client a refusé"), "refused");
  assert.equal(normalizeCarrierStatus("تم التسليم"), "delivered");
  assert.equal(normalizeCarrierStatus("قيد التوزيع"), "out_for_delivery");
  assert.equal(normalizeCarrierStatus(""), null);
});

test("moving parcel states all mean 'shipped' on the order", () => {
  assert.equal(mapShipmentStatusToOrderStatus("shipped"), "shipped");
  assert.equal(mapShipmentStatusToOrderStatus("in_transit"), "shipped");
  assert.equal(mapShipmentStatusToOrderStatus("out_for_delivery"), "shipped");
  assert.equal(mapShipmentStatusToOrderStatus("delivered"), "delivered");
  assert.equal(mapShipmentStatusToOrderStatus("refused"), "refused");
  assert.equal(mapShipmentStatusToOrderStatus("cancelled"), "cancelled");
  assert.equal(mapShipmentStatusToOrderStatus("draft"), null);
});

test("a rejected key never looks connected", async () => {
  await withFetch(
    async () => json({ message: "Unauthorized" }, 401),
    async () => {
      await assert.rejects(
        () => carrierAdapter("yalidine").test({ credentials: { api_id: "1", api_token: "x" } }),
        /رفضت Yalidine/,
      );
    },
  );
});

test("Yalidine parcel creation returns the tracking and label", async () => {
  let sent;
  await withFetch(
    async (url, init) => {
      sent = { url, body: JSON.parse(init.body) };
      return json([{ tracking: "YAL-778", label: "https://label/YAL-778" }]);
    },
    async () => {
      const result = await carrierAdapter("yalidine").create({
        credentials: { api_id: "1", api_token: "x" },
        integration: { origin_wilaya_name: "وهران" },
        parcel,
      });
      assert.equal(result.tracking, "YAL-778");
      assert.equal(result.label_url, "https://label/YAL-778");
      assert.equal(sent.body.is_stopdesk, false);
      assert.equal(sent.body.price, 4500);
      assert.equal(sent.body.order_id, "ORD-1");
    },
  );
});

test("cancelling a Yalidine parcel really hits its delete endpoint", async () => {
  let request;
  await withFetch(
    async (url, init) => {
      request = { url, method: init.method };
      return json({ deleted: true });
    },
    async () => {
      await carrierAdapter("yalidine").cancel({ credentials: { api_id: "1", api_token: "x" }, tracking: "YAL-778" });
    },
  );
  assert.equal(request.method, "DELETE");
  assert.match(request.url, /\/parcels\/YAL-778\/$/);
});

test("ZR Express logs in first, then creates the parcel", async () => {
  const calls = [];
  await withFetch(
    async (url, init) => {
      calls.push(url);
      if (url.endsWith("/auth/login")) return json({ token: "zr-token" });
      return json({ data: { tracking: "ZR-99" } });
    },
    async () => {
      const result = await carrierAdapter("zr_express").create({
        credentials: { api_key: "k", api_token: "t" },
        integration: {},
        parcel,
      });
      assert.equal(result.tracking, "ZR-99");
    },
  );
  assert.equal(calls.length, 2);
});

test("Ecotrack builds its base URL from the company slug", async () => {
  let url;
  await withFetch(
    async (target) => {
      url = target;
      return json({ tracking: "ECO-1" });
    },
    async () => {
      await carrierAdapter("ecotrack").create({
        credentials: { api_token: "t" },
        integration: { ecotrack_company: "dhd" },
        parcel,
      });
    },
  );
  assert.equal(url, "https://dhd.ecotrack.dz/api/v1/create/order");
  await assert.rejects(
    () => carrierAdapter("ecotrack").create({ credentials: { api_token: "t" }, integration: {}, parcel }),
    /Ecotrack/,
  );
});