const KEY = "dz_consent_v1";
const DEFAULT = { analytics: false, ads: false, decided: false };

export function readConsent() {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (!parsed) return DEFAULT;
    return {
      analytics: !!parsed.analytics,
      ads: !!parsed.ads,
      decided: !!parsed.decided,
    };
  } catch {
    return DEFAULT;
  }
}

export function applyConsent(consent) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  const gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };
  const analytics = consent.analytics ? "granted" : "denied";
  const ads = consent.ads ? "granted" : "denied";
  gtag("consent", "update", {
    analytics_storage: analytics,
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  });
  window.dispatchEvent(new CustomEvent("dz-consent-change", { detail: consent }));
}

export function saveConsent(consent) {
  if (typeof window === "undefined") return;
  const value = { analytics: !!consent.analytics, ads: !!consent.ads, decided: true };
  window.localStorage.setItem(KEY, JSON.stringify({ ...value, at: Date.now() }));
  applyConsent(value);
}

export function openConsentSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("dz-open-consent"));
}