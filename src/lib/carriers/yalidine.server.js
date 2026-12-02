const YALIDINE_BASE_URL = "https://api.yalidine.app/v1";

export async function testYalidineCredentials({ apiId, apiToken }) {
  const id = String(apiId || "").trim();
  const token = String(apiToken || "").trim();
  if (!id || !token) throw new Error("أدخل API ID و API Token");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${YALIDINE_BASE_URL}/wilayas/`, {
      method: "GET",
      headers: {
        "X-API-ID": id,
        "X-API-TOKEN": token,
        "Accept": "application/json",
      },
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("رفضت Yalidine بيانات الدخول؛ تحقق من API ID و API Token وتفعيل API لحسابك");
      }
      if (response.status === 429) throw new Error("وصلت إلى حد طلبات API؛ انتظر قليلاً ثم أعد المحاولة");
      throw new Error(`تعذر التحقق من Yalidine (HTTP ${response.status})`);
    }
    let data;
    try { data = JSON.parse(raw); } catch { throw new Error("استجابة Yalidine غير مفهومة"); }
    const items = Array.isArray(data) ? data : (data?.data || data?.wilayas || data?.items || []);
    return { ok: true, wilayas_count: Array.isArray(items) ? items.length : null, checked_at: new Date().toISOString() };
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("انتهت مهلة الاتصال بخادم Yalidine");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createYalidineParcel() {
  throw new Error("إنشاء الطرود غير مفعّل بعد: يجب أولاً إكمال مطابقة أسماء الولايات والبلديات ونوع الدفع والتسعير مع مرجع Yalidine.");
}
