import { me } from "@/auth/postgresClient";

export function currentUrl() {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}

export function safeReturnTo() {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get("returnTo") || params.get("from_url") || "/";
  // Validate to prevent open redirects
  if (!returnTo.startsWith("/") || returnTo.startsWith("//")) return "/";
  return returnTo;
}

export function returnToSearch(returnTo) {
  return returnTo && returnTo !== "/" ? { returnTo } : {};
}

export async function postAuthDestination(returnTo) {
  try {
    const user = await me();
    if (user) return returnTo && returnTo.startsWith("/") ? returnTo : "/dashboard";
  } catch {
    // ignore
  }
  return "/dashboard";
}
