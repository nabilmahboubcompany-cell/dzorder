// Round-robin order assignment across a store's order-confirmation team.
// Server-only helpers: every caller passes the service-role entity client in.
import { ROLE_DEFINITIONS } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const OPEN_STATUSES = ["new", "pending"];

const canConfirmOrders = (member) => {
  if (member.status !== "active") return false;
  const custom =
    member.permissions_customized === true ||
    (Array.isArray(member.permissions) && member.permissions.length > 0);
  const permissions = custom ? member.permissions : (ROLE_DEFINITIONS[member.role]?.permissions ?? []);
  return permissions.includes("*") || permissions.includes("orders.write");
};

export async function loadAssignees(db, storeId) {
  if (!storeId) return [];
  const rows = asArray(
    await db.TeamMember.filter({ store_id: storeId, status: "active" }, { sort: "created_date", limit: 50 }),
  );
  return rows.filter(canConfirmOrders).map((member) => ({
    id: member.id,
    user_id: member.user_id || "",
    name: member.full_name || member.email || "عضو",
    email: member.email || "",
  }));
}

export async function openOrderTally(db, storeId) {
  const rows = await db.Order.aggregate({
    query: { store_id: storeId, status: { $in: OPEN_STATUSES } },
    groupBy: "assigned_to_id",
  }).catch(() => null);
  const tally = {};
  (rows?.rows ?? []).forEach((row) => {
    if (row.assigned_to_id) tally[row.assigned_to_id] = row.count || 0;
  });
  return tally;
}

// Least-loaded member first, so distribution stays even without stored cursors.
export function pickAssignee(assignees, tally) {
  if (!assignees.length) return null;
  return [...assignees].sort((a, b) => (tally[a.id] || 0) - (tally[b.id] || 0))[0];
}

export async function assignOrderTo(db, { storeId, order, assignee }) {
  await db.Order.update(order.id, {
    assigned_to_id: assignee.id,
    assigned_to_name: assignee.name,
    assigned_at: new Date().toISOString(),
  });

  if (assignee.email) {
    await db.Notification.create({
      store_id: storeId,
      title: "طلب مُسند إليك",
      message: `الطلب ${order.order_number} — ${order.customer_name || ""}`,
      type: "order",
      is_read: false,
      link: `/orders/${order.id}`,
      recipient_email: assignee.email,
    }).catch(() => {});
  }

  return { id: assignee.id, name: assignee.name };
}

// Member who received the most recent assignment in this store — the cursor
// the rotation continues from.
export async function lastAssignedMemberId(db, storeId) {
  if (!storeId) return "";
  const page = await db.Order.filter({ store_id: storeId }, { sort: "-assigned_at", limit: 1 }).catch(() => null);
  const rows = asArray(page);
  return rows[0]?.assigned_to_id || "";
}

// Round-robin: the member after the last assignee, skipping disabled members
// (loadAssignees already drops everyone who is not active with orders.write).
export function pickRoundRobin(assignees, lastMemberId) {
  if (!assignees.length) return null;
  const index = assignees.findIndex((member) => member.id === lastMemberId);
  if (index === -1) return assignees[0];
  return assignees[(index + 1) % assignees.length];
}

// Never blocks order creation: a store with no team keeps unassigned orders.
export async function autoAssignOrder(db, storeId, order) {
  if (!order?.id) return null;
  const assignees = await loadAssignees(db, storeId);
  if (!assignees.length) return null;
  const lastMemberId = await lastAssignedMemberId(db, storeId);
  if (lastMemberId) {
    return assignOrderTo(db, { storeId, order, assignee: pickRoundRobin(assignees, lastMemberId) });
  }
  const tally = await openOrderTally(db, storeId);
  return assignOrderTo(db, { storeId, order, assignee: pickAssignee(assignees, tally) });
}

// Round-robin for a batch (intervention queue retries), continuing the rotation
// from the last assignment so no member receives everything at once.
export async function rotateAssignees(db, storeId, orders) {
  const assignees = await loadAssignees(db, storeId);
  if (!assignees.length) return { assigned: 0, members: 0 };
  let cursor = await lastAssignedMemberId(db, storeId);
  let assigned = 0;
  for (const order of orders) {
    const assignee = pickRoundRobin(assignees, cursor);
    if (!assignee) break;
    await assignOrderTo(db, { storeId, order, assignee });
    cursor = assignee.id;
    assigned += 1;
  }
  return { assigned, members: assignees.length };
}