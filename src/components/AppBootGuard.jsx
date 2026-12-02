import { useEffect } from "react";

// شبكة أمان أخيرة: خطأ في تحميل الوحدات أو في التهيئة لا يصل إلى React، فتظهر الصفحة بيضاء.
// إن لم يُرسم أي محتوى خلال 6 ثوانٍ أو وقع خطأ قبل الرسم، نعرض لوحة عربية بزر إعادة تحميل.
const MIN_CONTENT = 40;
const BOOT_TIMEOUT_MS = 6000;

export default function AppBootGuard() {
  useEffect(() => {
    let handled = false;
    const hasContent = () => (document.body?.innerText || "").trim().length > MIN_CONTENT;

    const showFallback = (message) => {
      if (handled || hasContent()) return;
      handled = true;
      const wrap = document.createElement("div");
      wrap.setAttribute("dir", "rtl");
      wrap.style.cssText =
        "min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#fcfcfd;color:#18181b;font-family:system-ui,-apple-system,sans-serif;text-align:center";
      const box = document.createElement("div");
      const title = document.createElement("h1");
      title.textContent = "حدث خطأ غير متوقع";
      title.style.cssText = "font-size:20px;font-weight:700;margin:0 0 8px";
      const text = document.createElement("p");
      text.textContent = message || "تعذّر تحميل الصفحة.";
      text.style.cssText = "font-size:13px;color:#6b6b76;margin:0 0 16px;max-width:520px;word-break:break-word";
      const button = document.createElement("button");
      button.textContent = "إعادة تحميل";
      button.style.cssText =
        "border:0;border-radius:8px;background:#09090b;color:#fff;padding:10px 18px;font-size:14px;font-weight:500;cursor:pointer";
      button.onclick = () => window.location.reload();
      box.append(title, text, button);
      wrap.append(box);
      document.body.replaceChildren(wrap);
    };

    const onError = (event) => showFallback(event?.error?.message || event?.message);
    const onRejection = (event) => showFallback(event?.reason?.message || String(event?.reason || ""));
    const timer = setTimeout(() => showFallback("لم تكتمل تهيئة الصفحة. أعد التحميل للمتابعة."), BOOT_TIMEOUT_MS);

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}