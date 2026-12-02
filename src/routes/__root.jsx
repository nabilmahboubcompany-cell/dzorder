import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import CookieConsent from "@/components/site/CookieConsent";
import AppBootGuard from "@/components/AppBootGuard";
import OfflineBar from "@/components/site/OfflineBar";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import { LOGO_URL, OG_IMAGE_URL } from "@/lib/brand";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "DzOrder — إدارة تجارتك على فيسبوك وإنستغرام" },
      {
        name: "description",
        content:
          "DzOrder منصة جزائرية لإدارة الطلبات والمخزون والتوصيل والمالية، مع متجر إلكتروني خاص بكل بائع.",
      },
      // بطاقة المشاركة: صورة المنصة الاحترافية لكل رابط يُشارك من الموقع.
      { property: "og:site_name", content: "DzOrder" },
      { property: "og:locale", content: "ar_DZ" },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:width", content: "1536" },
      { property: "og:image:height", content: "1024" },
      { property: "og:image:alt", content: "DzOrder — كل طلباتك ومخزونك وفلوسك في لوحة واحدة" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: LOGO_URL },
      { rel: "apple-touch-icon", href: LOGO_URL },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Tajawal:wght@400;500;700;800&family=Cairo:wght@400;600;700;900&family=Readex+Pro:wght@300;400;500;600;700&family=Almarai:wght@300;400;700;800&family=Rubik:wght@400;500;600;700&family=Noto+Kufi+Arabic:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <OfflineBar />
      <Outlet />
      <Toaster position="bottom-right" duration={4000} />
      <CookieConsent />
      <AppBootGuard />
    </AuthProvider>
  );
}

// حارس الإقلاع على مستوى المستند (لا يعتمد على React): إذا لم يُرسم أي محتوى بعد
// 7 ثوانٍ — لأن حزمة العميل لم تُشغَّل أو فشلت التهيئة — نعرض لوحة عربية بزر إعادة
// تحميل بدل صفحة بيضاء فارغة. تختفي اللوحة تلقائياً إذا ظهر المحتوى بعدها.
const BOOT_WATCHDOG = `
(function () {
  var panel = null;
  var RETRY_KEY = "dz-boot-retry";
  function visibleText() {
    var body = document.body;
    if (!body) return "";
    var text = body.innerText || "";
    if (panel) text = text.replace(panel.innerText || "", "");
    return text.trim();
  }
  function watch() {
    if (!window.MutationObserver || !document.body) return;
    var observer = new MutationObserver(function () {
      if (visibleText().length > 40) {
        try { sessionStorage.removeItem(RETRY_KEY); } catch (e) {}
      }
      if (panel && visibleText().length > 40) {
        panel.remove();
        panel = null;
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function paint(canRetry) {
    if (panel || visibleText().length > 40) return;
    // حزمة لم تُحمَّل (إعادة تجهيز الحزم على خادم المعاينة، أو انقطاع شبكة) تُصلَح
    // بإعادة تحميل واحدة. نحاول مرة واحدة في الجلسة قبل عرض اللوحة.
    if (canRetry) {
      try {
        if (!sessionStorage.getItem(RETRY_KEY)) {
          sessionStorage.setItem(RETRY_KEY, "1");
          window.location.reload();
          return;
        }
      } catch (e) {}
    }
    panel = document.createElement("div");
    panel.setAttribute("dir", "rtl");
    panel.setAttribute("role", "alert");
    panel.style.cssText = "min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#fcfcfd;color:#18181b;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center";
    var box = document.createElement("div");
    var title = document.createElement("h1");
    title.textContent = "\\u062a\\u0639\\u0630\\u0651\\u0631 \\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u0635\\u0641\\u062d\\u0629";
    title.style.cssText = "font-size:20px;font-weight:700;margin:0 0 8px";
    var text = document.createElement("p");
    text.textContent = "\\u0644\\u0645 \\u064a\\u064f\\u0639\\u0631\\u0636 \\u0645\\u062d\\u062a\\u0648\\u0649 \\u0647\\u0630\\u0647 \\u0627\\u0644\\u0635\\u0641\\u062d\\u0629. \\u0623\\u0639\\u062f \\u0627\\u0644\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0644\\u0644\\u0645\\u062a\\u0627\\u0628\\u0639\\u0629\\u060c \\u0648\\u0625\\u0646 \\u062a\\u0643\\u0631\\u0631 \\u0627\\u0644\\u0623\\u0645\\u0631 \\u0641\\u0627\\u0641\\u062a\\u062d \\u0627\\u0644\\u0631\\u0627\\u0628\\u0637 \\u0641\\u064a \\u0646\\u0627\\u0641\\u0630\\u0629 \\u062c\\u062f\\u064a\\u062f\\u0629.";
    text.style.cssText = "font-size:13px;color:#6b6b76;margin:0 0 16px;max-width:520px;line-height:1.7";
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "\\u0625\\u0639\\u0627\\u062f\\u0629 \\u062a\\u062d\\u0645\\u064a\\u0644";
    button.style.cssText = "border:0;border-radius:8px;background:#09090b;color:#fff;padding:10px 18px;font-size:14px;font-weight:500;cursor:pointer";
    button.onclick = function () { window.location.reload(); };
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(button);
    panel.appendChild(box);
    document.body.appendChild(panel);
    watch();
  }
  setTimeout(function () { paint(true); }, 7000);
  window.addEventListener("error", function () { setTimeout(function () { paint(false); }, 0); }, true);
  window.addEventListener("unhandledrejection", function () { setTimeout(function () { paint(false); }, 0); });
})();
`;

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <script dangerouslySetInnerHTML={{ __html: BOOT_WATCHDOG }} />
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}