// Audit trail for sensitive store actions. Every write goes through the
// service role from a server function that has already authorised the caller,
// so a failed log never blocks the action itself.
const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export async function logAudit(db, { storeId, user, access, action, entityType, entityId, summary, severity = "info", meta }) {
  if (!storeId || !action) return;
  await db.TeamAuditLog.create({
    store_id: storeId,
    actor_id: user?.id || "",
    actor_name: user?.full_name || user?.email || "النظام",
    actor_role: access?.isOwner ? "owner" : access?.role || "",
    action,
    entity_type: entityType || "",
    entity_id: entityId || "",
    summary: String(summary || "").slice(0, 400),
    severity,
    meta: meta && typeof meta === "object" ? meta : {},
  }).catch(() => {});
}

export async function listAudit(db, storeId, { limit = 100 } = {}) {
  const rows = asArray(await db.TeamAuditLog.filter({ store_id: storeId }, { sort: "-created_date", limit }));
  return rows.map((row) => ({
    id: row.id,
    actor_name: row.actor_name || "",
    actor_role: row.actor_role || "",
    action: row.action,
    entity_type: row.entity_type || "",
    entity_id: row.entity_id || "",
    summary: row.summary || "",
    severity: row.severity || "info",
    created_date: row.created_date,
  }));
}