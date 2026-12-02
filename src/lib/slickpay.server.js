import { secrets } from "base44:runtime";

const BASES = {
  prod: "https://prodapi.slick-pay.com/api/v2",
  test: "https://devapi.slick-pay.com/api/v2",
};

const PAID_STATUS = /pay(é|e)|paid|complet|réussi|reussi|succ|valid/i;

export function slickpayMode() {
  const mode = String(secrets.get("SLICKPAY_MODE") || "prod").trim().toLowerCase();
  return ["test", "sandbox", "dev"].includes(mode) ? "test" : "prod";
}

function publicKey() {
  return String(secrets.get("SLICKPAY_PUBLIC_KEY") || "").trim();
}

export function slickpayConfigured() {
  return Boolean(publicKey());
}

function webhookSecret() {
  return String(secrets.get("SLICKPAY_SECRET_KEY") || "").trim();
}

// The webhook carries the shared secret in the URL, and the same secret is sent
// with the invoice as SlickPay's `webhook_signature`.
export function slickpayWebhookUrl(origin) {
  const base = `${origin}/api/slickpay-webhook`;
  const secret = webhookSecret();
  return secret ? `${base}?token=${encodeURIComponent(secret)}` : base;
}

function unwrap(payload) {
  let data = payload?.data ?? payload;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      data = {};
    }
  }
  return data || {};
}

// SlickPay answers validation problems with a French message plus an `errors`
// map. The first field error is the one that actually explains the failure.
function errorMessage(payload, fallback) {
  const fieldError = payload?.errors && typeof payload.errors === "object"
    ? Object.values(payload.errors).flat().filter(Boolean)[0]
    : null;
  return String(fieldError || payload?.message || fallback);
}

async function call(path, { method = "GET", body } = {}) {
  const key = publicKey();
  if (!key) throw new Error("الدفع الإلكتروني غير مهيّأ على المنصة بعد");
  const response = await fetch(`${BASES[slickpayMode()]}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
      // SlickPay's server rejects requests that do not look like a browser
      // (403 from Apache), so the gateway call always identifies itself as one.
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Authorization: `Bearer ${key}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = errorMessage(payload, "");
    if (response.status === 401 || response.status === 403) {
      throw new Error("بوابة الدفع رفضت الطلب: تحقق من مفتاح SlickPay أو تواصل معنا عبر واتساب لتفعيل حسابك يدوياً");
    }
    throw new Error(detail || `تعذر الاتصال ببوابة الدفع (HTTP ${response.status})`);
  }
  return payload;
}

export async function createSlickpayInvoice({ amount, returnUrl, webhookUrl, contact, description }) {
  const total = Math.round(Number(amount) || 0);
  if (total < 100) throw new Error("المبلغ الأدنى للدفع الإلكتروني هو 100 دج");

  // SlickPay rejects names shorter than two characters and requires a full
  // contact block plus at least one invoice item.
  const fullName = String(contact?.name || "").trim() || "Client DzOrder";
  const parts = fullName.split(/\s+/).filter(Boolean);
  let firstname = (parts[0] || "Client").slice(0, 60);
  let lastname = (parts.slice(1).join(" ") || "DzOrder").slice(0, 60);
  if (firstname.length < 2) firstname = "Client";
  if (lastname.length < 2) lastname = "DzOrder";

  const label = String(description || contact?.note || "DzOrder").slice(0, 120);
  const body = {
    amount: total,
    url: returnUrl,
    firstname,
    lastname,
    phone: String(contact?.phone || "").replace(/[^\d+]/g, "").slice(0, 20) || "0000000000",
    email: String(contact?.email || "").slice(0, 120) || "client@dzorder.app",
    address: String(contact?.address || "").trim().slice(0, 200) || "Algérie",
    items: [{ name: label, price: total, quantity: 1 }],
    note: String(contact?.note || label).slice(0, 200),
  };
  if (webhookUrl) body.webhook_url = webhookUrl;
  const signature = webhookSecret();
  if (signature) body.webhook_signature = signature;

  const payload = await call("/users/invoices", { method: "POST", body });
  const data = unwrap(payload);
  const id = payload?.id ?? data.id;
  const url = payload?.url ?? data.url;
  if (!id || !url) throw new Error("استجابة بوابة الدفع غير صالحة");
  return { id: String(id), url: String(url) };
}

export async function getSlickpayInvoice(id) {
  const key = String(id);

  // The details endpoint is not available for every invoice, but the list
  // always carries `completed` and `pay_status`.
  const detail = await call(`/users/invoices/${encodeURIComponent(key)}`).catch(() => null);
  if (detail) {
    const data = unwrap(detail);
    const completed = Number(detail?.completed ?? data.completed) === 1;
    const status = String(data.status || data.payment_status || "").trim();
    const paid = completed || PAID_STATUS.test(status);
    return { paid, status: status || (paid ? "paid" : "unpaid"), amount: Number(data.amount) || 0 };
  }

  const list = await call("/users/invoices");
  const rows = Array.isArray(list?.data) ? list.data : [];
  const row = rows.find((item) => String(item?.id) === key) || null;
  if (!row) return { paid: false, status: "unknown", amount: 0 };

  const paid =
    Number(row.completed) === 1 ||
    Number(row.pay_status) === 1 ||
    PAID_STATUS.test(String(row.status || ""));
  return { paid, status: String(row.status || ""), amount: Number(row.amount) || 0 };
}