import { decryptSecret, encryptSecret } from "@/lib/secret-box.server";

const round = (value) => Math.round(Number(value) || 0);
const day = (value) => String(value || "").slice(0, 10);

const GRAPH_VERSION = "v21.0";
const TIKTOK_API = "https://business-api.tiktok.com/open_api/v1.3";

export const PLATFORM_LABEL = { meta: "Meta", tiktok: "TikTok", google: "Google" };

async function graph(path, params) {
  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  });
  const response = await fetch(url.toString());
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) {
    throw new Error(body?.error?.message || `Meta API ${response.status}`);
  }
  return body;
}

async function tiktok(path, { token, params, method = "GET" }) {
  const url = new URL(`${TIKTOK_API}/${path}`);
  if (method === "GET") {
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    });
  }
  const response = await fetch(url.toString(), {
    method,
    headers: { "Access-Token": token, "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(params || {}),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || (body.code && body.code !== 0)) {
    throw new Error(body?.message || `TikTok API ${response.status}`);
  }
  return body;
}

/** Reads campaign-level daily spend for a window from the ad platform. */
export async function fetchPlatformSpend({ account, credentials, from, to }) {
  if (account.platform === "meta") {
    const accountId = String(account.account_id || "").replace(/^act_/, "");
    const body = await graph(`act_${accountId}/insights`, {
      access_token: credentials.access_token,
      level: "campaign",
      fields: "campaign_name,spend,date_start",
      time_increment: "1",
      limit: "500",
      time_range: JSON.stringify({ since: from, until: to }),
    });
    return (body.data || []).map((row) => ({
      campaign: row.campaign_name || "بدون اسم",
      spend: Number(row.spend) || 0,
      date: day(row.date_start),
    }));
  }

  if (account.platform === "tiktok") {
    const report = await tiktok("report/integrated/get/", {
      token: credentials.access_token,
      params: {
        advertiser_id: account.account_id,
        report_type: "BASIC",
        data_level: "AUCTION_CAMPAIGN",
        dimensions: JSON.stringify(["campaign_id"]),
        metrics: JSON.stringify(["spend"]),
        start_date: from,
        end_date: to,
        page_size: 500,
      },
    });
    const list = report?.data?.list || [];
    const names = new Map();
    try {
      const campaigns = await tiktok("campaign/get/", {
        token: credentials.access_token,
        params: { advertiser_id: account.account_id, fields: JSON.stringify(["campaign_id", "campaign_name"]), page_size: 500 },
      });
      (campaigns?.data?.list || []).forEach((row) => names.set(String(row.campaign_id), row.campaign_name));
    } catch {
      // Names are a nicety; ids still sync the spend.
    }
    return list.map((row) => ({
      campaign: names.get(String(row.dimensions?.campaign_id)) || `حملة ${row.dimensions?.campaign_id || ""}`.trim(),
      spend: Number(row.metrics?.spend) || 0,
      date: day(row.dimensions?.stat_time_day || from),
    }));
  }

  throw new Error("هذه المنصة لا تدعم مزامنة الإنفاق بعد");
}

export async function testPlatformAccount({ account, credentials }) {
  if (account.platform === "meta") {
    const accountId = String(account.account_id || "").replace(/^act_/, "");
    const body = await graph(`act_${accountId}`, {
      access_token: credentials.access_token,
      fields: "name,account_status,currency",
    });
    return { name: body.name || "", currency: body.currency || "", status: body.account_status };
  }
  if (account.platform === "tiktok") {
    const body = await tiktok("advertiser/info/", {
      token: credentials.access_token,
      params: { advertiser_ids: JSON.stringify([account.account_id]) },
    });
    const info = body?.data?.list?.[0] || {};
    return { name: info.name || "", currency: info.currency || "", status: info.status };
  }
  throw new Error("هذه المنصة لا تدعم اختبار الاتصال بعد");
}

export const readCredentials = (account) =>
  decryptSecret({ iv: account.credentials_iv, ciphertext: account.credentials_ciphertext });

export const writeCredentials = (payload) => encryptSecret(payload);

export { round };