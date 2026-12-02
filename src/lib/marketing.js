// Shared (client + server) helpers for the marketing module.
// No secrets and no request APIs here so both sides can import it.

export const CHANNELS = [
  { value: "whatsapp", label: "واتساب" },
  { value: "sms", label: "رسالة SMS" },
];

export const AUDIENCES = [
  { value: "all", label: "كل من طلب منك", hint: "كل الأرقام التي سجّلت طلباً واحداً على الأقل" },
  { value: "delivered", label: "زبائن استلموا طلباً", hint: "الأفضل للعروض والشراء المتكرر" },
  { value: "inactive", label: "لم يشتروا منذ 30 يوماً", hint: "استرجاع زبائن قدامى" },
  { value: "abandoned", label: "سلات متروكة مفتوحة", hint: "لم يكملوا الطلب" },
  { value: "wilaya", label: "زبائن ولاية محددة", hint: "استهداف جغرافي" },
];

export const TRIGGERS = [
  { value: "order_created", label: "عند وصول طلب جديد", hint: "رسالة تأكيد أو ترحيب فورية" },
  { value: "order_delivered", label: "عند تسليم الطلب", hint: "شكر وطلب تقييم" },
  { value: "cart_abandoned", label: "عند ترك سلة", hint: "تذكير قبل أن ينسى" },
];

export const PLACEHOLDERS = ["{name}", "{store}", "{order}", "{total}"];

export const TRIGGER_LABEL = Object.fromEntries(TRIGGERS.map((item) => [item.value, item.label]));
export const AUDIENCE_LABEL = Object.fromEntries(AUDIENCES.map((item) => [item.value, item.label]));
export const CHANNEL_LABEL = Object.fromEntries(CHANNELS.map((item) => [item.value, item.label]));

export const digits = (value) => String(value || "").replace(/\D/g, "");

// Algerian numbers are dialled internationally by WhatsApp as 213XXXXXXXXX.
export function waPhone(phone) {
  const raw = digits(phone);
  if (!raw) return "";
  if (raw.startsWith("213")) return raw;
  if (raw.startsWith("0")) return `213${raw.slice(1)}`;
  return `213${raw}`;
}

export function renderMessage(body, vars = {}) {
  return String(body || "")
    .replaceAll("{name}", vars.name || "")
    .replaceAll("{store}", vars.store || "")
    .replaceAll("{order}", vars.order || "")
    .replaceAll("{total}", vars.total || "")
    .trim();
}

export function channelLink(channel, phone, body) {
  const text = encodeURIComponent(body || "");
  if (channel === "sms") return `sms:${digits(phone)}?body=${text}`;
  return `https://wa.me/${waPhone(phone)}?text=${text}`;
}

export function defaultBody() {
  return "مرحباً {name} 👋\nمعك {store}. طلبك {order} وصلنا وسنتصل بك لتأكيده.";
}