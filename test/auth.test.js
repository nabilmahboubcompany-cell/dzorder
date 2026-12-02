import { test } from "node:test";
import assert from "node:assert";

const auth = await import("../src/lib/auth-server.js");

test("auth-server: validateEmail accepts valid emails", () => {
  assert.ok(auth.validateEmail("test@example.com"));
  assert.ok(!auth.validateEmail("invalid"));
  assert.ok(!auth.validateEmail(""));
  assert.ok(!auth.validateEmail(null));
});

test("auth-server: validatePassword enforces minimum length", () => {
  assert.deepStrictEqual(auth.validatePassword("short"), { valid: false, reason: "Password must be at least 8 characters" });
  assert.deepStrictEqual(auth.validatePassword("longenough"), { valid: true });
});

test("auth-server: hashPassword produces different hashes for same password", async () => {
  const h1 = await auth.hashPassword("testpassword123");
  const h2 = await auth.hashPassword("testpassword123");
  assert.notEqual(h1, h2);
  assert.ok(await auth.verifyPassword("testpassword123", h1));
  assert.ok(await auth.verifyPassword("testpassword123", h2));
  assert.ok(!(await auth.verifyPassword("wrongpassword", h1)));
});

test("auth-server: checkRateLimit blocks after max attempts", () => {
  const key = "test:" + Date.now();
  for (let i = 0; i < 3; i++) {
    const r = auth.checkRateLimit(key, 3, 60000);
    assert.ok(r.allowed);
  }
  const blocked = auth.checkRateLimit(key, 3, 60000);
  assert.ok(!blocked.allowed);
});
