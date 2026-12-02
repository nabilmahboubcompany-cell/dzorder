// Bearer-key authentication for the merchant API. The key itself is never
// stored: only its SHA-256 hash, so a leaked database row cannot be replayed.
const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export const hashApiKey = async (value) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

export const generateApiKey = () => {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const secret = Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return { key: `dz_${secret}`, prefix: `dz_${secret.slice(0, 8)}` };
};

const json = (body, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, content-type, x-api-key",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      ...extraHeaders,
    },
  });

export { json as apiJson };

const bearer = (request) => {
  const header = request.headers.get("authorization") || "";
  if (header.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  return (request.headers.get("x-api-key") || "").trim();
};

/**
 * Resolve the key, check the scope and the per-minute rate limit.
 * Returns `{ response }` on rejection so the route can return it verbatim.
 */
export async function authenticateApiRequest({ db, request, scope }) {
  const started = Date.now();
  const raw = bearer(request);
  if (!raw || !raw.startsWith("dz_")) {
    return { response: json({ error: "missing_api_key", message: "أضف المفتاح في ترويسة Authorization: Bearer" }, 401) };
  }
  const keyHash = await hashApiKey(raw);
  const record = asArray(await db.ApiKey.filter({ key_hash: keyHash }, { limit: 1 }))[0];
  if (!record || record.is_active === false) {
    return { response: json({ error: "invalid_api_key", message: "المفتاح غير صالح أو ملغى" }, 401) };
  }
  const scopes = Array.isArray(record.scopes) ? record.scopes : [];
  if (!scopes.includes(scope)) {
    return {
      response: json({ error: "insufficient_scope", message: `المفتاح لا يملك الصلاحية ${scope}` }, 403),
      record,
      started,
    };
  }
  const since = new Date(Date.now() - 60_000).toISOString();
  const used = await db.ApiRequestLog
    .count({ key_id: record.id, created_date: { $gte: since } })
    .catch(() => 0);
  const limit = Math.max(1, Number(record.rate_limit_per_min) || 60);
  if (used >= limit) {
    return {
      response: json(
        { error: "rate_limited", message: `تجاوزت الحد ${limit} طلباً في الدقيقة` },
        429,
        { "retry-after": "60" },
      ),
      record,
      started,
    };
  }
  return { record, started };
}

export async function logApiRequest(db, record, { request, status, started, error = "" }) {
  const url = new URL(request.url);
  await db.ApiRequestLog.create({
    store_id: record.store_id,
    key_id: record.id,
    key_name: record.name || "",
    method: request.method,
    path: url.pathname,
    status_code: status,
    duration_ms: Math.max(0, Date.now() - started),
    ip: (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "").slice(0, 60),
    error: String(error).slice(0, 300),
  }).catch(() => null);
  await db.ApiKey.update(record.id, {
    last_used_at: new Date().toISOString(),
    request_count: Number(record.request_count || 0) + 1,
  }).catch(() => null);
  await db.IntegrationLog.create({
    store_id: record.store_id,
    kind: "api",
    action: `${request.method} ${url.pathname}`,
    target: record.name || "مفتاح API",
    status: status >= 200 && status < 300 ? "success" : "failed",
    reason: error || (status >= 400 ? `HTTP ${status}` : ""),
    duration_ms: Math.max(0, Date.now() - started),
    ref_id: record.id,
  }).catch(() => null);
}