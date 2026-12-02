/**
 * Client-side authentication HTTP client.
 *
 * All DB operations go through server-side endpoints (Cloudflare Workers).
 * No database credentials are exposed to the browser.
 *
 * This replaces the previous implementation that directly accessed Neon DB.
 */

const API_BASE = "/api/auth";

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include", // Send HttpOnly cookies
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    let body;
    try { body = await res.json(); } catch { body = {}; }
    const err = new Error(body?.error?.message || res.statusText);
    err.status = res.status;
    err.code = body?.error?.code;
    throw err;
  }
  return res.json();
}

export async function me() {
  try {
    return await apiFetch("/me", { method: "GET" });
  } catch (err) {
    if (err.status === 401 || err.status === 403) return null;
    throw err;
  }
}

export async function isAuthenticated() {
  const user = await me();
  return !!user;
}

export async function getUserId() {
  const user = await me();
  return user ? user.id : null;
}

export async function signIn(email, password) {
  return apiFetch("/sign-in", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function signUp(userData) {
  return apiFetch("/sign-up", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export async function requestReset(email) {
  return apiFetch("/request-reset", { method: "POST", body: JSON.stringify({ email }) });
}

export async function resetPassword(token, password) {
  return apiFetch("/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });
}

export async function signOut() {
  try {
    await apiFetch("/sign-out", { method: "POST" });
  } catch {
    // Ignore errors during signout
  }
}

export function getAccessToken() {
  // No client-side token; auth is via HttpOnly cookie
  return null;
}

export function removeAccessToken() {
  // Server handles cookie clearing
  signOut();
}

export async function loginWithProvider(provider, returnTo) {
  window.location.href = `/api/auth/${provider}/start?returnTo=${encodeURIComponent(returnTo || "/")}`;
}

export default {
  me,
  isAuthenticated,
  getUserId,
  signIn,
  signUp,
  signOut,
  getAccessToken,
  removeAccessToken,
  loginWithProvider,
};