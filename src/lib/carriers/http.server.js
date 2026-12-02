/**
 * Thin fetch wrapper shared by every courier adapter: one timeout, one error
 * shape, so a provider outage reads as a clear Arabic message in the UI.
 */
export async function carrierRequest({ url, method = "GET", headers = {}, body, timeout = 15000, providerName = "شركة التوصيل" }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(`رفضت ${providerName} بيانات الدخول؛ تحقق من المفاتيح وتفعيل API للحساب`);
      }
      if (response.status === 429) throw new Error(`وصلت إلى حد طلبات ${providerName}؛ انتظر قليلاً ثم أعد المحاولة`);
      if (response.status === 404) throw new Error(`${providerName}: الطرد غير موجود لديها`);
      const detail = extractMessage(raw);
      throw new Error(`${providerName}: ${detail || `فشل الطلب (HTTP ${response.status})`}`);
    }
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return { raw };
    }
  } catch (error) {
    if (error?.name === "AbortError") throw new Error(`انتهت مهلة الاتصال بخادم ${providerName}`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function extractMessage(raw) {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    const message = parsed?.message || parsed?.error || parsed?.detail || parsed?.errors;
    if (typeof message === "string") return message;
    if (message && typeof message === "object") return Object.values(message).flat().filter(Boolean).join(" — ").slice(0, 240);
    return "";
  } catch {
    return String(raw).replace(/<[^>]*>/g, " ").trim().slice(0, 240);
  }
}

/** Couriers wrap their payloads differently; this digs the useful object out. */
export function firstRecord(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] || null;
  if (data.data) return firstRecord(data.data);
  if (data.parcel) return firstRecord(data.parcel);
  if (data.order) return firstRecord(data.order);
  if (data.result) return firstRecord(data.result);
  if (Array.isArray(data.items)) return data.items[0] || null;
  return typeof data === "object" ? data : null;
}

export function pickTracking(data) {
  const record = firstRecord(data);
  if (!record) return "";
  const value =
    record.tracking ||
    record.tracking_number ||
    record.code_tracking ||
    record.code ||
    record.suivi ||
    record.reference_tracking ||
    "";
  return String(value || "").trim();
}

export function pickLabelUrl(data) {
  const record = firstRecord(data);
  if (!record) return "";
  return String(record.label || record.label_url || record.etiquette || record.pdf || "").trim();
}