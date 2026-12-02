import test from "node:test";
import assert from "node:assert/strict";
import { requirePermission, resolveStoreAccess } from "../src/lib/team-access.js";

function mockBase44({ user, ownedStore = null, member = null, memberStore = null }) {
  const calls = { userUpdates: [], memberUpdates: [] };
  const db = {
    Store: {
      filter: async (query) => query.created_by_id === user.id && ownedStore ? [ownedStore] : [],
      get: async (id) => memberStore?.id === id ? memberStore : null,
    },
    TeamMember: {
      filter: async (query) => member && query.email === member.email ? [member] : [],
      update: async (_id, patch) => {
        calls.memberUpdates.push(patch);
        Object.assign(member, patch);
        return member;
      },
    },
    User: {
      update: async (_id, patch) => {
        calls.userUpdates.push(patch);
        Object.assign(user, patch);
        return user;
      },
    },
  };
  return { base44: { asServiceRole: { entities: db } }, calls };
}

test("resolves a merchant only to the store they own", async () => {
  const user = { id: "u1", email: "owner@example.com" };
  const store = { id: "store-1", created_by_id: "u1" };
  const { base44 } = mockBase44({ user, ownedStore: store });
  const access = await resolveStoreAccess(base44, user);
  assert.equal(access.store.id, "store-1");
  assert.equal(access.isOwner, true);
  assert.deepEqual(access.permissions, ["*"]);
});

test("links an invited team member to their assigned store on first sign-in", async () => {
  const user = { id: "u2", email: "operator@example.com", store_id: "" };
  const member = { id: "m1", email: "operator@example.com", store_id: "store-2", role: "order_operator", status: "invited" };
  const store = { id: "store-2", created_by_id: "u1" };
  const { base44, calls } = mockBase44({ user, member, memberStore: store });
  const access = await resolveStoreAccess(base44, user);
  assert.equal(access.store.id, "store-2");
  assert.equal(access.isOwner, false);
  assert.ok(access.permissions.includes("orders.read"));
  assert.equal(user.store_id, "store-2");
  assert.equal(member.status, "active");
  assert.equal(member.user_id, "u2");
  assert.equal(calls.userUpdates.length, 1);
});

test("a suspended team member is denied and loses their store binding", async () => {
  const user = { id: "u3", email: "suspended@example.com", store_id: "store-3" };
  const member = { id: "m3", email: "suspended@example.com", store_id: "store-3", role: "manager", status: "suspended" };
  const store = { id: "store-3", created_by_id: "u1" };
  const { base44 } = mockBase44({ user, member, memberStore: store });
  const access = await resolveStoreAccess(base44, user);
  assert.equal(access.store, null);
  assert.equal(access.suspended, true);
  assert.deepEqual(access.permissions, []);
  assert.equal(user.store_id, "");
});

test("an unrelated account cannot resolve another merchant store", async () => {
  const user = { id: "u5", email: "stranger@example.com" };
  const member = { id: "m5", email: "other@example.com", store_id: "store-5", status: "active", role: "manager" };
  const store = { id: "store-5", created_by_id: "u1" };
  const { base44 } = mockBase44({ user, member, memberStore: store });
  const access = await resolveStoreAccess(base44, user);
  assert.equal(access.store, null);
  assert.deepEqual(access.permissions, []);
});

test("server permission checks reject a member without the requested capability", () => {
  assert.throws(() => requirePermission({ permissions: ["orders.read"] }, "finance.read"), { code: "FORBIDDEN" });
});

test("custom team permissions are restricted to the assignable permission allowlist", async () => {
  const user = { id: "u4", email: "custom@example.com" };
  const member = {
    id: "m4",
    email: "custom@example.com",
    store_id: "store-4",
    role: "manager",
    status: "active",
    permissions_customized: true,
    permissions: ["orders.read", "finance.write", "store.manage", "admin"],
  };
  const store = { id: "store-4", created_by_id: "u1" };
  const { base44 } = mockBase44({ user, member, memberStore: store });
  const access = await resolveStoreAccess(base44, user);
  assert.deepEqual(access.permissions, ["orders.read", "finance.write"]);
});
