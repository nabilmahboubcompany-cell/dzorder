// عرض آمن لبيانات الربط: المزوّد والحالة وتاريخ الربط وآخر مزامنة فقط.
// لا أسرار، لا رموز، لا حقول تشفير.
const stamp = (value) => value || "";

export const carrierSafeRow = (row) => ({
  id: row.id,
  kind: "carrier",
  provider: row.provider || "",
  label: row.account_label || "",
  status: row.status || "disconnected",
  is_active: row.is_active === true,
  connected_at: stamp(row.created_date),
  last_sync_at: stamp(row.last_sync_at),
});

export const channelSafeRow = (row) => ({
  id: row.id,
  kind: "channel",
  provider: row.provider || "custom",
  label: row.label || "",
  status: row.status || "active",
  is_active: row.status !== "paused",
  connected_at: stamp(row.created_date),
  last_sync_at: stamp(row.last_order_at),
});

export const adAccountSafeRow = (row) => ({
  id: row.id,
  kind: "ad_account",
  provider: row.platform || "meta",
  label: row.account_name || row.account_id || "",
  status: row.status || "disconnected",
  is_active: row.is_active !== false,
  connected_at: stamp(row.created_date),
  last_sync_at: stamp(row.last_sync_at),
});