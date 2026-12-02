// مسودة الفورم المتعدد الخطوات: تُحفظ محلياً أثناء التعبئة وتُستعاد عند العودة،
// وتُمسح بعد إرسال الطلب. لا شيء يُرسل للخادم قبل التأكيد.
const keyFor = (slug, productId) => `dz_form_draft_${slug || "store"}_${productId || "item"}`;

export function readFormDraft(slug, productId) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(keyFor(slug, productId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    // المسودة صالحة لثلاثة أيام فقط.
    if (parsed.saved_at && Date.now() - parsed.saved_at > 3 * 24 * 60 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeFormDraft(slug, productId, draft) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      keyFor(slug, productId),
      JSON.stringify({ ...draft, saved_at: Date.now() }),
    );
  } catch {
    /* التخزين المحلي ممتلئ أو محجوب */
  }
}

export function clearFormDraft(slug, productId) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(keyFor(slug, productId));
  } catch {
    /* لا شيء */
  }
}