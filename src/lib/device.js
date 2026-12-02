const KEY = "dz_device_id";

// Stable per-browser id used for "trust this device" and for the device
// blocklist. Created lazily, never sent anywhere except the order payload.
export function getDeviceId() {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() || `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}