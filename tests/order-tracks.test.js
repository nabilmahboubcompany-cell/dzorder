import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./alias-hook.mjs", import.meta.url);

/**
 * المساران مستقلان: الحالة القديمة (status) تبقى مشتقة منهما حتى لا تتأثر
 * الشاشات القائمة، وتغيير مسار لا يغيّر الآخر.
 */
const {
  CONFIRMATION_TRANSITIONS,
  DELIVERY_TRANSITIONS,
  currentTracks,
  legacyStatusFor,
  tracksFromLegacy,
} = await import("../src/lib/order-tracks.js");

test("legacy status maps to the two tracks", () => {
  assert.deepEqual(tracksFromLegacy("new"), { confirmation_status: "pending_confirmation", delivery_status: "not_shipped" });
  assert.deepEqual(tracksFromLegacy("confirmed"), { confirmation_status: "confirmed", delivery_status: "not_shipped" });
  assert.deepEqual(tracksFromLegacy("shipped"), { confirmation_status: "confirmed", delivery_status: "shipped" });
  assert.deepEqual(tracksFromLegacy("delivered"), { confirmation_status: "confirmed", delivery_status: "delivered" });
  assert.deepEqual(tracksFromLegacy("refused"), { confirmation_status: "rejected", delivery_status: "cancelled" });
});

test("tracks derive back into the legacy status", () => {
  assert.equal(legacyStatusFor("pending_confirmation", "not_shipped"), "new");
  assert.equal(legacyStatusFor("confirmed", "not_shipped"), "confirmed");
  assert.equal(legacyStatusFor("confirmed", "shipped"), "shipped");
  assert.equal(legacyStatusFor("confirmed", "delivered"), "delivered");
  assert.equal(legacyStatusFor("rejected", "not_shipped"), "cancelled");
  assert.equal(legacyStatusFor("no_answer", "not_shipped"), "pending");
});

test("a delivery change never touches the confirmation track", () => {
  const order = { status: "confirmed", confirmation_status: "confirmed", delivery_status: "not_shipped" };
  const tracks = currentTracks(order);
  assert.equal(tracks.confirmation_status, "confirmed");
  assert.equal(DELIVERY_TRANSITIONS[tracks.delivery_status].includes("shipped"), true);
  assert.equal(legacyStatusFor(tracks.confirmation_status, "shipped"), "shipped");
});

test("a confirmation change never touches the delivery track", () => {
  const order = { status: "shipped", delivery_status: "shipped" };
  const tracks = currentTracks(order);
  assert.equal(tracks.delivery_status, "shipped");
  assert.equal(CONFIRMATION_TRANSITIONS[tracks.confirmation_status].includes("no_answer"), true);
  assert.equal(legacyStatusFor("no_answer", tracks.delivery_status), "shipped");
});

test("retry is only reachable from rejected or no_answer", () => {
  assert.deepEqual(CONFIRMATION_TRANSITIONS.rejected, ["pending_confirmation"]);
  assert.equal(CONFIRMATION_TRANSITIONS.no_answer.includes("pending_confirmation"), true);
  assert.equal(CONFIRMATION_TRANSITIONS.confirmed.includes("pending_confirmation"), false);
});