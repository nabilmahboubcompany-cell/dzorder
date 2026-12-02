// Meta Conversions API — server-side events, so conversions survive ad blockers.
const GRAPH_VERSION = "v19.0";

async function sha256(value) {
  const bytes = new TextEncoder().encode(String(value || "").trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const phoneForMeta = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return `213${digits}`;
};

/**
 * Sends one server-side conversion for a store. Never throws: a failed send
 * must not affect the order it belongs to.
 */
export async function sendMetaConversion({ store, eventName, order, items = [], origin = "" }) {
  const token = store?.meta_capi_token;
  const pixelId = store?.meta_pixel_id;
  if (!token || !pixelId) return;

  try {
    const phone = phoneForMeta(order?.phone);
    const userData = {};
    if (phone) {
      userData.ph = [await sha256(phone)];
      userData.external_id = [await sha256(phone)];
    }
    if (order?.customer_name) userData.fn = [await sha256(String(order.customer_name).split(" ")[0])];

    const body = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: order?.id || "",
          action_source: "website",
          ...(origin ? { event_source_url: `${origin}/shop/${store.slug}` } : {}),
          user_data: userData,
          custom_data: {
            currency: "DZD",
            value: Math.round(Number(order?.total) || 0),
            order_id: order?.order_number || "",
            content_type: "product",
            content_ids: items.map((item) => item.product_id).filter(Boolean),
            num_items: items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
          },
        },
      ],
    };

    await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
  } catch {
    // silently ignored — the storefront order is already saved
  }
}

export const metaEventName = (store) =>
  store?.meta_conversion_event === "lead" ? "Lead" : "Purchase";