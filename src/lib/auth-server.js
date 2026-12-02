/**
 * Server-side authentication module for DzOrder.
 *
 * Runs exclusively on Cloudflare Workers. Uses Neon PostgreSQL via
 * the @neondatabase/serverless driver (to be installed).
 *
 * Password hashing: PBKDF2 via Web Crypto API (built into Workers).
 * Session: opaque token stored in DB, returned via HttpOnly cookie.
 *
 * SECURITY: This module must NEVER be imported by browser code.
 */

// ── Password Hashing (PBKDF2 via Web Crypto — Workers native) ────────────

const PBKDF2_ITERATIONS = 600000; // OWASP 2024 recommendation for PBKDF2-HMAC-SHA256
const LEGACY_ITERATIONS = 100000; // backward-compat for existing hashes
const SALT_BYTES = 16;
const KEY_BYTES = 32;

async function deriveKey(password, salt, iterations) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: iterations || PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial, KEY_BYTES * 8
  );
  return new Uint8Array(derived);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await deriveKey(password, salt);
  // Format: iterations:salt:hash (all base64)
  const encode = (b) => btoa(String.fromCharCode(...b));
  return `${PBKDF2_ITERATIONS}:${encode(salt)}:${encode(hash)}`;
}

export async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || typeof password !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [iterationsStr, saltB64, hashB64] = parts;
  const iterations = Number(iterationsStr);
  if (!Number.isInteger(iterations) || iterations <= 0 || iterations > 10_000_000) return false;
  let salt, expectedHash;
  try {
    salt = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
    expectedHash = Uint8Array.from(atob(hashB64), c => c.charCodeAt(0));
  } catch {
    return false;
  }
  if (salt.length !== SALT_BYTES || expectedHash.length !== KEY_BYTES) return false;
  const actualHash = await deriveKey(password, salt, iterations);
  // Constant-time comparison
  if (actualHash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHash.length; i++) {
    diff |= actualHash[i] ^ expectedHash[i];
  }
  return diff === 0;
}

// ── Session Token Generation ─────────────────────────────────────────────

export function generateSessionToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function hashToken(token) {
  // SHA-256 hash of token for DB storage
  const enc = new TextEncoder();
  const data = enc.encode(token);
  return crypto.subtle.digest("SHA-256", data).then(buf =>
    Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("")
  );
}

// ── Cookie Helpers ────────────────────────────────────────────────────────

export function buildSetCookie(name, value, options = {}) {
  const {
    maxAge = 0,
    httpOnly = true,
    secure = true,
    sameSite = "Strict",
    path = "/",
    domain,
  } = options;
  let cookie = `${name}=${value}; Path=${path}`;
  if (maxAge > 0) cookie += `; Max-Age=${maxAge}`;
  if (httpOnly) cookie += "; HttpOnly";
  if (secure) cookie += "; Secure";
  if (sameSite) cookie += `; SameSite=${sameSite}`;
  if (domain) cookie += `; Domain=${domain}`;
  return cookie;
}

export function buildClearCookie(name, path = "/") {
  return `${name}=; Path=${path}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

// ── Rate Limiting (in-memory for dev, KV for production) ────────────────

const rateLimitStore = new Map();

// In-memory fallback (dev / single-isolate). Workers production should use checkRateLimitDb.
export function checkRateLimit(key, maxAttempts, windowMs) {
  const now = Date.now();
  const record = rateLimitStore.get(key);
  if (!record || now - record.windowStart > windowMs) {
    rateLimitStore.set(key, { count: 1, windowStart: now });
    return { allowed: true, remaining: maxAttempts - 1 };
  }
  if (record.count >= maxAttempts) {
    return { allowed: false, remaining: 0, retryAfter: Math.ceil((record.windowStart + windowMs - now) / 1000) };
  }
  record.count++;
  return { allowed: true, remaining: maxAttempts - record.count };
}

// Distributed rate limiting via Neon atomic upsert. Use this in route handlers.
export async function checkRateLimitDb(sql, key, maxAttempts, windowMs) {
  const now = Date.now();
  // Atomic upsert + increment within window; reset if expired.
  const rows = await sql`
    INSERT INTO rate_limit_entries (key, count, window_start)
    VALUES (${key}, 1, NOW())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit_entries.window_start + (${windowMs}::bigint) < NOW()
                  THEN 1 ELSE rate_limit_entries.count + 1 END,
      window_start = CASE WHEN rate_limit_entries.window_start + (${windowMs}::bigint) < NOW()
                      THEN NOW() ELSE rate_limit_entries.window_start END
    RETURNING count, window_start
  `;
  const row = rows[0];
  const windowStart = new Date(row.window_start).getTime();
  if (row.count > maxAttempts) {
    return { allowed: false, remaining: 0, retryAfter: Math.ceil((windowStart + windowMs - now) / 1000) };
  }
  return { allowed: true, remaining: maxAttempts - row.count };
}

// ── Input Validation ─────────────────────────────────────────────────────

export function validateEmail(email) {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password) {
  if (!password || typeof password !== "string") return { valid: false, reason: "Password required" };
  if (password.length < 8) return { valid: false, reason: "Password must be at least 8 characters" };
  if (password.length > 128) return { valid: false, reason: "Password too long" };
  return { valid: true };
}

// ── Response Helpers ─────────────────────────────────────────────────────

export function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export function errorResponse(message, status = 400, code = "ERROR") {
  return jsonResponse({ error: { code, message } }, status);
}

// ── Cookie Parsing ─────────────────────────────────────────────────────

export function parseCookies(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = {};
  cookieHeader.split(";").forEach(part => {
    const [key, ...val] = part.trim().split("=");
    if (key) cookies[key.trim()] = val.join("=").trim();
  });
  return cookies;
}
