import { readConsent } from "@/lib/consent";

const TIKTOK_EVENTS = {
  ViewContent: "ViewContent",
  AddToCart: "AddToCart",
  InitiateCheckout: "InitiateCheckout",
  Purchase: "CompletePayment",
};

const SNAP_EVENTS = {
  ViewContent: "VIEW_CONTENT",
  AddToCart: "ADD_CART",
  InitiateCheckout: "START_CHECKOUT",
  Purchase: "PURCHASE",
};

/**
 * حدث متصفح واحد لكل منصة. eventID يُمرَّر للمنصات التي تدعمه (Meta/TikTok)
 * حتى يتوحّد مع الحدث المرسل من الخادم ولا يُحسب الشراء مرتين.
 */
export function trackPixel(event, params, options = {}) {
  if (typeof window === "undefined") return;
  const consent = readConsent();
  if (!consent.ads) return;
  const eventID = options.eventID || "";
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", event, params || {}, eventID ? { eventID } : undefined);
    }
    if (window.ttq && typeof window.ttq.track === "function") {
      window.ttq.track(TIKTOK_EVENTS[event] || event, params || {}, eventID ? { event_id: eventID } : undefined);
    }
    if (typeof window.snaptr === "function") {
      window.snaptr("track", SNAP_EVENTS[event] || event, {
        ...(params || {}),
        client_dedup_id: eventID || undefined,
      });
    }
    if (typeof window.gtag === "function") {
      window.gtag("event", event === "Purchase" ? "purchase" : event.toLowerCase(), {
        ...(params || {}),
        transaction_id: eventID || undefined,
      });
    }
  } catch {
    // tracking must never break the storefront
  }
}