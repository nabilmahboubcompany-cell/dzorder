import { decryptSecret } from "@/lib/secret-box.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const GRAPH_VERSION = "v21.0";
const TIKTOK_API = "https://business-api.tiktok.com/open_api/v1.3";

async function sha256(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const hashedPhone = async (phone) => {
  const digits = String(phone || "").replace(/\D/g, "").slice(-9);
  if (!digits) return "";
  return sha256(`213${digits}`);
};

async function postJson(url, body, headers = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const text = await response.text().catch(() => "");
  if (!response.ok) throw new Error(`${response.status} ${text.slice(0, 160)}`);
  return text;
}

/**
 * Sends the Purchase conversion to every connected ad platform, once per
 * order per platform. Called only when an order becomes confirmed.
 */
export async function sendOrderPurchaseEvent({ base44, order }) {
  if (!order?.id) return [];
  const db = base44.asServiceRole.entities;
  const accounts = asArray(
    await db.AdAccount.filter({ store_id: order.store_id, is_active: true, capi_enabled: true }, { limit: 10 }).catch(
      () => [],
    ),
  );
  if (!accounts.length) return [];

  const eventTime = Math.floor(Date.now() / 1000);
  const value = round(order.total);
  const phoneHash = await hashedPhone(order.phone);
  const results = [];

  for (const account of accounts) {
    const platform = account.platform || "meta";
    const dedupKey = `${order.id}:${platform}:Purchase`;
    const already = asArray(
      await db.ConversionEvent.filter({ store_id: order.store_id, dedup_key: dedupKey }, { limit: 1 }).catch(() => []),
    );
    if (already.length) {
      results.push({ platform, status: "skipped", reason: "duplicate" });
      continue;
    }

    let status = "sent";
    let error = "";
    try {
      const credentials = await decryptSecret({
        iv: account.credentials_iv,
        ciphertext: account.credentials_ciphertext,
      });
      const capiToken = credentials.capi_token || credentials.access_token;

      if (platform === "meta") {
        if (!account.pixel_id || !capiToken) throw new Error("Pixel ID أو توكن Meta غير مضبوط");
        await postJson(
          `https://graph.facebook.com/${GRAPH_VERSION}/${account.pixel_id}/events`,
          {
            data: [
              {
                event_name: "Purchase",
                event_time: eventTime,
                event_id: order.id,
                action_source: "website",
                user_data: { ph: phoneHash ? [phoneHash] : undefined, external_id: [await sha256(order.id)] },
                custom_data: { currency: "DZD", value, order_id: order.order_number || order.id },
              },
            ],
            access_token: capiToken,
          },
        );
      } else if (platform === "tiktok") {
        if (!account.pixel_id || !capiToken) throw new Error("Pixel ID أو توكن TikTok غير مضبوط");
        await postJson(
          `${TIKTOK_API}/event/track/`,
          {
            event_source: "web",
            event_source_id: account.pixel_id,
            data: [
              {
                event: "CompletePayment",
                event_time: eventTime,
                event_id: order.id,
                user: { phone: phoneHash || undefined, external_id: await sha256(order.id) },
                properties: { currency: "DZD", value, order_id: order.order_number || order.id },
              },
            ],
          },
          { "Access-Token": capiToken },
        );
      } else if (platform === "google") {
        if (!account.pixel_id || !capiToken) throw new Error("Measurement ID أو API secret غير مضبوط");
        const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
          account.pixel_id,
        )}&api_secret=${encodeURIComponent(capiToken)}`;
        await postJson(url, {
          client_id: order.tracking_token || order.id,
          events: [
            {
              name: "purchase",
              params: {
                transaction_id: order.id,
                value,
                currency: "DZD",
                items: [{ item_id: order.order_number || order.id, quantity: 1 }],
              },
            },
          ],
        });
      } else {
        throw new Error("منصة غير مدعومة");
      }
    } catch (sendError) {
      status = "failed";
      error = String(sendError?.message || sendError).slice(0, 300);
    }

    await db.ConversionEvent.create({
      store_id: order.store_id,
      order_id: order.id,
      order_number: order.order_number || "",
      platform,
      event_name: "Purchase",
      event_id: order.id,
      dedup_key: dedupKey,
      value,
      status,
      sent_at: new Date().toISOString(),
      error,
    }).catch(() => null);

    results.push({ platform, status, error });
  }

  return results;
}

/**
 * حدث تجريبي من اللوحة: يرسل شراءً بقيمة صفر لكل حساب CAPI مفعّل ويعيد نتيجة
 * كل منصة، دون تسجيله في تقرير أحداث التحويل.
 */
export async function sendTestConversion({ base44, storeId }) {
  const db = base44.asServiceRole.entities;
  const accounts = asArray(
    await db.AdAccount.filter({ store_id: storeId, is_active: true, capi_enabled: true }, { limit: 10 }).catch(
      () => [],
    ),
  );
  if (!accounts.length) {
    return { ok: false, error: "لا يوجد حساب إعلاني مفعّل عليه CAPI", results: [] };
  }

  const eventTime = Math.floor(Date.now() / 1000);
  const testId = `test_${Date.now()}`;
  const results = [];

  for (const account of accounts) {
    const platform = account.platform || "meta";
    const label = account.account_name || account.account_id || platform;
    try {
      const credentials = await decryptSecret({
        iv: account.credentials_iv,
        ciphertext: account.credentials_ciphertext,
      });
      const capiToken = credentials.capi_token || credentials.access_token;
      const externalId = [await sha256(testId)];

      if (platform === "meta") {
        if (!account.pixel_id || !capiToken) throw new Error("Pixel ID أو توكن Meta غير مضبوط");
        await postJson(`https://graph.facebook.com/${GRAPH_VERSION}/${account.pixel_id}/events`, {
          data: [
            {
              event_name: "Purchase",
              event_time: eventTime,
              event_id: testId,
              action_source: "website",
              user_data: { external_id: externalId },
              custom_data: { currency: "DZD", value: 0, order_id: "TEST" },
            },
          ],
          access_token: capiToken,
        });
      } else if (platform === "tiktok") {
        if (!account.pixel_id || !capiToken) throw new Error("Pixel ID أو توكن TikTok غير مضبوط");
        await postJson(
          `${TIKTOK_API}/event/track/`,
          {
            event_source: "web",
            event_source_id: account.pixel_id,
            data: [
              {
                event: "CompletePayment",
                event_time: eventTime,
                event_id: testId,
                user: { external_id: externalId },
                properties: { currency: "DZD", value: 0, order_id: "TEST" },
              },
            ],
          },
          { "Access-Token": capiToken },
        );
      } else if (platform === "google") {
        if (!account.pixel_id || !capiToken) throw new Error("Measurement ID أو API secret غير مضبوط");
        await postJson(
          `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
            account.pixel_id,
          )}&api_secret=${encodeURIComponent(capiToken)}`,
          {
            client_id: testId,
            events: [
              { name: "purchase", params: { transaction_id: testId, value: 0, currency: "DZD" } },
            ],
          },
        );
      } else {
        throw new Error("منصة غير مدعومة");
      }

      results.push({ platform, account: label, status: "sent", error: "" });
    } catch (error) {
      results.push({
        platform,
        account: label,
        status: "failed",
        error: String(error?.message || error).slice(0, 200),
      });
    }
  }

  return { ok: results.some((row) => row.status === "sent"), results, event_id: testId };
}