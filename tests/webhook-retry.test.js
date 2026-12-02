import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyWebhookResponse,
  nextWebhookAttempt,
  webhookRetryDelayMs,
  validateWebhookUrl,
} from "../src/lib/webhook-retry.js";

test("accepts only public HTTPS webhook URLs", () => {
  assert.equal(validateWebhookUrl("https://example.com/hooks"), "https://example.com/hooks");
  for (const value of [
    "http://example.com/hooks",
    "javascript:alert(1)",
    "https://localhost/hook",
    "https://127.0.0.1/hook",
    "https://10.0.0.4/hook",
    "https://192.168.1.2/hook",
    "https://172.16.0.2/hook",
    "https://user:pass@example.com/hook",
    "not a url",
  ]) assert.equal(validateWebhookUrl(value), null, value);
});

test("classifies successful responses as delivered", () => {
  assert.equal(classifyWebhookResponse(200), "delivered");
  assert.equal(classifyWebhookResponse(204), "delivered");
});

test("retries timeouts, rate limits, network errors and server failures", () => {
  for (const status of [0, 408, 425, 429, 500, 502, 503]) {
    assert.equal(classifyWebhookResponse(status), "retry");
  }
});

test("does not retry permanent client errors", () => {
  for (const status of [400, 401, 403, 404, 422]) {
    assert.equal(classifyWebhookResponse(status), "failed");
  }
});

test("uses capped exponential-like retry schedule", () => {
  assert.equal(webhookRetryDelayMs(1), 60_000);
  assert.equal(webhookRetryDelayMs(2), 300_000);
  assert.equal(webhookRetryDelayMs(6), 21_600_000);
  assert.equal(webhookRetryDelayMs(99), 21_600_000);
});

test("schedules retry and stops after max attempts", () => {
  const now = Date.parse("2026-11-20T12:00:00.000Z");
  assert.deepEqual(nextWebhookAttempt({ attemptCount: 1, now, responseStatus: 503 }), {
    status: "retrying",
    nextAttemptAt: "2026-11-20T12:01:00.000Z",
  });
  assert.deepEqual(nextWebhookAttempt({ attemptCount: 6, now, responseStatus: 503 }), {
    status: "failed",
    nextAttemptAt: null,
  });
  assert.deepEqual(nextWebhookAttempt({ attemptCount: 1, now, responseStatus: 200 }), {
    status: "delivered",
    nextAttemptAt: null,
  });
});
