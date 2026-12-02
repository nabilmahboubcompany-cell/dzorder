import { useEffect } from "react";
import { readConsent } from "@/lib/consent";

const AD_COOKIES = ["_fbp", "_fbc", "_tt_enable_cookie", "_ttp", "ttclid", "ttcsid", "ttcsid_", "_scid", "_scclid"];

function clearAdCookies() {
  if (typeof document === "undefined") return;
  const host = window.location.hostname;
  const domains = [host, `.${host}`, host.split(".").slice(-2).join("."), `.${host.split(".").slice(-2).join(".")}`];
  document.cookie.split(";").forEach((entry) => {
    const name = entry.split("=")[0].trim();
    if (!AD_COOKIES.some((prefix) => name.startsWith(prefix))) return;
    domains.forEach((domain) => {
      document.cookie = `${name}=; path=/; max-age=0`;
      document.cookie = `${name}=; path=/; domain=${domain}; max-age=0`;
    });
  });
}

function loadMeta(pixelId) {
  if (window.fbq) {
    window.fbq("track", "PageView");
    return;
  }
  const script = document.createElement("script");
  script.id = "dz-meta-pixel";
  script.async = true;
  script.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`;
  document.head.appendChild(script);
}

function loadTikTok(pixelId) {
  if (window.ttq) {
    window.ttq.page();
    return;
  }
  const script = document.createElement("script");
  script.id = "dz-tiktok-pixel";
  script.async = true;
  script.text = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=n;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]={};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${pixelId}');ttq.page();}(window,document,'ttq');`;
  document.head.appendChild(script);
}

function loadSnap(pixelId) {
  if (window.snaptr) {
    window.snaptr("track", "PAGE_VIEW");
    return;
  }
  const script = document.createElement("script");
  script.id = "dz-snap-pixel";
  script.async = true;
  script.src = "https://sc-static.net/scevent.min.js";
  script.onload = () => {
    if (typeof window.snaptr === "function") {
      window.snaptr("init", pixelId);
      window.snaptr("track", "PAGE_VIEW");
    }
  };
  document.head.appendChild(script);
}

function loadGtag({ ga4, ads }) {
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };
  if (!document.getElementById("dz-gtag")) {
    const script = document.createElement("script");
    script.id = "dz-gtag";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ga4 || ads}`;
    document.head.appendChild(script);
  }
  window.gtag("js", new Date());
  if (ga4) window.gtag("config", ga4, { anonymize_ip: true });
  if (ads) window.gtag("config", ads);
}

function loadGtm(containerId) {
  if (document.getElementById("dz-gtm")) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  const script = document.createElement("script");
  script.id = "dz-gtm";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
  document.head.appendChild(script);
}

function stopTracking() {
  clearAdCookies();
  ["dz-meta-pixel", "dz-tiktok-pixel", "dz-snap-pixel", "dz-gtag", "dz-gtm"].forEach((id) =>
    document.getElementById(id)?.remove(),
  );
  window.fbq = undefined;
  window.ttq = undefined;
  window.snaptr = undefined;
}

export default function StoreTracking({ store }) {
  const ids = {
    meta: String(store?.meta_pixel_id || "").trim(),
    tiktok: String(store?.tiktok_pixel_id || "").trim(),
    snap: String(store?.snap_pixel_id || "").trim(),
    ga4: String(store?.ga4_measurement_id || "").trim(),
    ads: String(store?.google_ads_id || "").trim(),
    gtm: String(store?.gtm_container_id || "").trim(),
  };
  const key = Object.values(ids).join("|");

  useEffect(() => {
    if (!key.replace(/\|/g, "")) return;

    const boot = () => {
      const consent = readConsent();
      if (!consent.ads && !consent.analytics) {
        stopTracking();
        return;
      }
      // البكسلات الإعلانية تُحمّل بموافقة الإعلانات فقط، وأدوات التحليل بموافقة التحليلات.
      if (consent.ads) {
        if (ids.meta) loadMeta(ids.meta);
        if (ids.tiktok) loadTikTok(ids.tiktok);
        if (ids.snap) loadSnap(ids.snap);
      }
      if (consent.analytics) {
        if (ids.ga4 || ids.ads) loadGtag({ ga4: ids.ga4, ads: consent.ads ? ids.ads : "" });
        if (ids.gtm) loadGtm(ids.gtm);
      }
      if (!consent.ads) clearAdCookies();
    };

    boot();
    const onChange = () => boot();
    window.addEventListener("dz-consent-change", onChange);
    return () => window.removeEventListener("dz-consent-change", onChange);
  }, [key]);

  return null;
}