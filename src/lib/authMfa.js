import { signIn } from "@/auth/postgresClient";

export async function loginWithMfa(email, password) {
  // Sign in via the new PostgreSQL-backed endpoint
  const result = await signIn(email, password);
  return result;
}

export async function continueMfa(result, returnTo) {
  // MFA challenge is handled by the new backend
  // For now, redirect to MFA page
  const url = new URL("/mfa", window.location.origin);
  url.search = new URLSearchParams({ from_url: returnTo });
  window.location.assign(url.href);
}

// provider: "google" | "microsoft" | "facebook" | "apple"
export async function loginWithSocial(provider, returnTo) {
  // OAuth provider login - redirect to provider start endpoint
  const url = new URL(`/api/auth/${provider}/start`, window.location.origin);
  url.search = new URLSearchParams({ returnTo: returnTo || "/" });
  window.location.assign(url.href);
}

export function loginWithGoogle(returnTo) {
  return loginWithSocial("google", returnTo);
}
