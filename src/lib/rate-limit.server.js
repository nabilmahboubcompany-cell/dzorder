// حماية بسيطة ضد الإغراق على النقاط العامة.
// تعمل داخل نسخة الـ Worker الواحدة (ذاكرة قصيرة العمر) — طبقة أولى فقط،
// والحد الحقيقي يبقى على مستوى المنصة.
import { getRequest } from "@tanstack/react-start/server";

const buckets = new Map();
const MAX_KEYS = 5000;

function clientKey() {
  try {
    const request = getRequest();
    const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "")
      .split(",")[0]
      .trim();
    return ip || "unknown";
  } catch {
    return "unknown";
  }
}

/** يرفع 429 إذا تجاوز الطالب الحد المسموح في النافذة الزمنية. */
export function enforceRateLimit(scope, { limit, windowMs }) {
  const key = `${scope}:${clientKey()}`;
  const stamp = Date.now();
  const hits = (buckets.get(key) || []).filter((time) => stamp - time < windowMs);

  if (hits.length >= limit) {
    throw Object.assign(new Error("عدد المحاولات كبير. انتظر قليلاً ثم أعد المحاولة."), { status: 429 });
  }

  hits.push(stamp);
  buckets.set(key, hits);

  if (buckets.size > MAX_KEYS) {
    for (const [entry, times] of buckets) {
      if (!times.some((time) => stamp - time < windowMs)) buckets.delete(entry);
    }
  }
}