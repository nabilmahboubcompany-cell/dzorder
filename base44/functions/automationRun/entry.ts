import { secrets } from "base44:runtime";

// غلاف رقيق يستدعي منفّذ الأتمتة داخل التطبيق من سير عمل مجدول.
// كل المنطق يبقى في /api/automation-run حتى لا يتكرر في مكانين.
// لا يحتاج إعداد سر إضافي: يستخدم المفتاح الداخلي الموجود في إعدادات التطبيق.
const APP_URL = "https://dzorder.base44.app";
const INTERNAL_KEY_NAME = "DZORDER_CARRIER_ENCRYPTION_KEY";

export default async function (req: Request): Promise<Response> {
  const internalKey = secrets.get(INTERNAL_KEY_NAME);
  if (!internalKey) {
    return Response.json({ ok: false, error: "المفتاح الداخلي للتطبيق غير متاح" }, { status: 503 });
  }

  const response = await fetch(`${APP_URL}/api/automation-run`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-automation-secret": internalKey,
    },
    body: "{}",
  });

  const text = await response.text();
  return Response.json({
    ok: response.ok,
    status: response.status,
    result: text.slice(0, 2000),
  });
}