// Client-safe subscription helpers (no secrets, no request APIs).
export const subscriptionBlocked = (subscription) => {
  if (!subscription) return false;
  if (["expired", "cancelled", "pending"].includes(subscription.status)) return true;
  const expiry = subscription.status === "trial" ? subscription.trial_ends_at : subscription.current_period_end;
  if (!expiry) return false;
  const timestamp = new Date(expiry).getTime();
  return Number.isFinite(timestamp) && timestamp <= Date.now();
};

// Normalises a local Algerian number to the international form WhatsApp needs.
export const whatsappNumber = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  return digits;
};