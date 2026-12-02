export const WEBHOOK_MAX_ATTEMPTS = 6;

// Every outbound event a store can subscribe to.
export const WEBHOOK_EVENTS = [
  { value: "order.created", label: "طلب جديد" },
  { value: "order.confirmed", label: "تأكيد طلب" },
  { value: "order.shipped", label: "شحن طلب" },
  { value: "order.delivered", label: "تسليم طلب" },
  { value: "order.returned", label: "إرجاع أو رفض" },
  { value: "stock.changed", label: "تغيّر مخزون" },
];

export const WEBHOOK_EVENT_VALUES = WEBHOOK_EVENTS.map((event) => event.value);
export const DEFAULT_WEBHOOK_EVENTS = ["order.created"];

export function validateWebhookUrl(value) {
  let url;
  try { url = new URL(String(value || "")); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
    host === "127.0.0.1" || host === "::1" ||
    /^10\./.test(host) || /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^169\.254\./.test(host)
  ) return null;
  return url.toString();
}

// 1 minute, 5 minutes, 30 minutes, 2 hours, then every 6 hours.
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000, 6 * 60 * 60_000];

export function webhookRetryDelayMs(attemptCount) {
  const index = Math.max(0, Math.min(RETRY_DELAYS_MS.length - 1, Number(attemptCount) - 1));
  return RETRY_DELAYS_MS[index];
}

export function classifyWebhookResponse(status) {
  const code = Number(status) || 0;
  if (code >= 200 && code < 300) return "delivered";
  if (code === 408 || code === 425 || code === 429 || code >= 500 || code === 0) return "retry";
  return "failed";
}

export function nextWebhookAttempt({ attemptCount, maxAttempts = WEBHOOK_MAX_ATTEMPTS, now = Date.now(), responseStatus = 0 }) {
  const result = classifyWebhookResponse(responseStatus);
  if (result === "delivered") return { status: "delivered", nextAttemptAt: null };
  if (result === "failed" || attemptCount >= maxAttempts) return { status: "failed", nextAttemptAt: null };
  return {
    status: "retrying",
    nextAttemptAt: new Date(now + webhookRetryDelayMs(attemptCount)).toISOString(),
  };
}