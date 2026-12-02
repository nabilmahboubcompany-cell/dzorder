import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  ASSIGNABLE_PERMISSIONS,
  PERMISSION_LABELS,
  TEAM_ROLE_OPTIONS,
  TEAM_ROLE_VALUES,
  TEAM_DEPARTMENTS,
  getSubscriptionContext,
  permissionsFor,
  requirePermission,
  resolveStoreAccess,
  sanitizePermissions,
} from "@/lib/team-access";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { listAudit, logAudit } from "@/lib/audit";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const now = () => new Date().toISOString();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_VALUES = TEAM_ROLE_VALUES;
const INVITE_DAYS = 7;

async function logActivity(db, { store, member, action, details, actor }) {
  await db.TeamActivity.create({
    store_id: store.id,
    member_id: member?.id || "",
    member_name: member?.full_name || member?.email || "",
    member_email: member?.email || "",
    action,
    details: details || "",
    actor_email: actor?.email || "",
  }).catch(() => {});
}

async function loadAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, access, store: access.store };
}

async function requireOwner(context) {
  const loaded = await loadAccess(context);
  if (!loaded.access.isOwner) throw Object.assign(new Error("إدارة الفريق للمالك فقط"), { status: 403 });
  const { subscription, plan } = await assertPlanFeature(loaded.db, loaded.store.id, "team");
  return { ...loaded, subscription, plan };
}

const memberView = (member) => ({
  id: member.id,
  email: member.email,
  full_name: member.full_name || "",
  role: member.role,
  role_label: TEAM_ROLE_OPTIONS.find((role) => role.value === member.role)?.label || member.role,
  department: member.department || "orders_confirmation",
  department_label: TEAM_DEPARTMENTS.find((item) => item.value === (member.department || "orders_confirmation"))?.label || "فريق تأكيد الطلبات",
  status: member.status || "invited",
  permissions: member.permissions_customized === true || (Array.isArray(member.permissions) && member.permissions.length > 0)
    ? sanitizePermissions(member.permissions)
    : permissionsFor(member.role),
  custom_permissions: member.permissions_customized === true || (Array.isArray(member.permissions) && member.permissions.length > 0),
  invited_at: member.invited_at || member.created_date,
  invite_expires_at: member.invite_expires_at || "",
  invite_active: Boolean(
    member.invite_token &&
      (!member.invite_expires_at || new Date(member.invite_expires_at).getTime() > Date.now()),
  ),
  joined_at: member.joined_at || "",
  user_id: member.user_id || "",
});

export const getTeam = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { base44, db, access, store } = await loadAccess(context);
    const { subscription, plan } = await getSubscriptionContext(base44, store);
    const expiry = subscription?.status === "trial" ? subscription?.trial_ends_at : subscription?.current_period_end;
    const subscriptionCurrent = ["active", "trial"].includes(subscription?.status || "") &&
      (!expiry || !Number.isFinite(new Date(expiry).getTime()) || new Date(expiry).getTime() > Date.now());
    const business = (plan?.features || []).includes("team") && subscriptionCurrent;

    if (!access.isOwner && !access.permissions.includes("team.read") && !access.permissions.includes("*")) {
      throw Object.assign(new Error("لا تملك صلاحية عرض الفريق"), { status: 403 });
    }

    const members = business
      ? asArray(await db.TeamMember.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }))
      : [];

    return {
      members: members.map(memberView),
      is_owner: access.isOwner,
      business,
      plan_name: plan?.name || subscription?.plan_name || "",
      seat_limit: Number(plan?.limits?.max_team_members) || null,
      seats_used: members.length,
      roles: TEAM_ROLE_OPTIONS,
      departments: TEAM_DEPARTMENTS,
      assignable_permissions: ASSIGNABLE_PERMISSIONS,
      permission_labels: PERMISSION_LABELS,
      store_name: store.name,
    };
  });

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      email: z.string().max(160).regex(EMAIL, "بريد إلكتروني غير صالح"),
      role: z.enum(ROLE_VALUES),
      department: z.enum(["orders_confirmation", "orders_followup", "shipment_followup", "inventory", "catalog", "finance", "management"]).default("orders_confirmation"),
      permissions: z.array(z.string().max(40)).max(20).optional(),
      permissions_customized: z.boolean().optional(),
      full_name: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { base44, db, store, access } = await requireOwner(context);
    const email = data.email.trim().toLowerCase();
    if (email === String(context.user.email || "").toLowerCase()) {
      throw new Error("لا يمكنك دعوة نفسك");
    }

    const memberships = asArray(await db.TeamMember.filter({ email }, { limit: 10 }));
    if (memberships.some((member) => member.store_id !== store.id)) {
      throw new Error("هذا البريد مرتبط بمتجر آخر. لا يمكن ربط الحساب بأكثر من متجر حالياً.");
    }
    const members = asArray(await db.TeamMember.filter({ store_id: store.id }, { limit: 50 }));
    if (members.some((member) => String(member.email || "").toLowerCase() === email)) {
      throw new Error("هذا البريد عضو في الفريق بالفعل");
    }
    await assertPlanCapacity(db, store.id, {
      featureKey: "team", entityName: "TeamMember", limitKey: "max_team_members", label: "عضو فريق",
    });

    const member = await db.TeamMember.create({
      store_id: store.id,
      email,
      full_name: data.full_name?.trim() || "",
      role: data.role,
      department: data.department,
      status: "invited",
      permissions: data.permissions_customized ? sanitizePermissions(data.permissions) : [],
      permissions_customized: data.permissions_customized === true,
      invited_by_email: context.user.email || "",
      invited_at: now(),
    });

    // Real platform invitation; the result is reported as-is to the owner.
    let inviteSent = false;
    let inviteError = "";
    try {
      await base44.users.inviteUser(email, "user");
      inviteSent = true;
    } catch (error) {
      inviteError =
        "لم تُرسل الدعوة تلقائياً (قد يكون البريد مسجلاً مسبقاً أو الدعوات معطّلة). أُضيف العضو إلى القائمة وسيُربط بحسابه عند تسجيل الدخول.";
    }

    await logActivity(db, {
      store,
      member,
      action: "invite",
      details: `دعوة ${email} بدور ${TEAM_ROLE_OPTIONS.find((role) => role.value === data.role)?.label || data.role}`,
      actor: context.user,
    });
    await logAudit(db, {
      storeId: store.id,
      user: context.user,
      access,
      action: "team.invite",
      entityType: "TeamMember",
      entityId: member.id,
      summary: `دعوة ${email} بدور ${TEAM_ROLE_OPTIONS.find((role) => role.value === data.role)?.label || data.role}`,
    });

    await db.Notification.create({
      store_id: store.id,
      title: "دعوة عضو جديد إلى الفريق",
      message: `${email} — ${TEAM_ROLE_OPTIONS.find((role) => role.value === data.role)?.label || data.role}`,
      type: "team_invite",
      link: "/team",
      recipient_email: email,
      event_key: `team-invite-${member.id}`,
    }).catch(() => {});

    return { member: memberView(member), invite_sent: inviteSent, invite_error: inviteError };
  });

export const updateTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      member_id: z.string().min(1).max(64),
      role: z.enum(ROLE_VALUES).optional(),
      department: z.enum(["orders_confirmation", "orders_followup", "shipment_followup", "inventory", "catalog", "finance", "management"]).optional(),
      status: z.enum(["invited", "active", "suspended"]).optional(),
      permissions: z.array(z.string().max(40)).max(20).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const member = await db.TeamMember.get(data.member_id).catch(() => null);
    if (!member || member.store_id !== store.id) throw Object.assign(new Error("العضو غير موجود"), { status: 404 });
    if (String(member.email).toLowerCase() === String(context.user.email).toLowerCase()) {
      throw new Error("لا يمكنك تعديل صلاحياتك بنفسك");
    }

    const patch = {};
    if (data.role) {
      patch.role = data.role;
      patch.permissions = data.permissions !== undefined ? sanitizePermissions(data.permissions) : [];
      patch.permissions_customized = data.permissions !== undefined;
    } else if (data.permissions !== undefined) {
      patch.permissions = sanitizePermissions(data.permissions);
      patch.permissions_customized = true;
    }
    if (data.status) patch.status = data.status;
    if (data.department) patch.department = data.department;

    const updated = await db.TeamMember.update(member.id, patch);

    // A suspended member loses store access immediately (RLS keys on store_id).
    if (data.status === "suspended" || data.status === "invited") {
      const users = asArray(await db.User.filter({ email: member.email }, { limit: 1 }));
      if (users[0] && users[0].id !== context.user.id) {
        await db.User.update(users[0].id, { store_id: "" }).catch(() => {});
      }
    }

    if (data.role && data.role !== member.role) {
      await logActivity(db, {
        store,
        member,
        action: "role_change",
        details: `${member.role} → ${data.role}`,
        actor: context.user,
      });
    }
    if (data.status === "suspended") {
      await logActivity(db, { store, member, action: "suspend", details: "تم إيقاف الوصول", actor: context.user });
    }
    if (data.status === "active") {
      await logActivity(db, { store, member, action: "activate", details: "تم تفعيل الوصول", actor: context.user });
    }

    await logAudit(db, {
      storeId: store.id,
      user: context.user,
      access: { isOwner: true, role: "owner" },
      action: data.status ? `team.${data.status}` : "team.update",
      entityType: "TeamMember",
      entityId: member.id,
      severity: data.status === "suspended" ? "warning" : "info",
      summary: `تعديل صلاحيات ${member.email}${data.role ? ` — الدور: ${data.role}` : ""}${data.status ? ` — الحالة: ${data.status}` : ""}`,
      meta: { role: data.role || member.role, status: data.status || member.status },
    });

    return { member: memberView(updated) };
  });

export const removeTeamMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ member_id: z.string().min(1).max(64) }))
  .handler(async ({ context, data }) => {
    const { db, store } = await requireOwner(context);
    const member = await db.TeamMember.get(data.member_id).catch(() => null);
    if (!member || member.store_id !== store.id) throw Object.assign(new Error("العضو غير موجود"), { status: 404 });

    const users = asArray(await db.User.filter({ email: member.email }, { limit: 1 }));
    if (users[0] && users[0].id !== context.user.id) {
      await db.User.update(users[0].id, { store_id: "" }).catch(() => {});
    }

    await logActivity(db, { store, member, action: "remove", details: "تمت إزالة العضو من الفريق", actor: context.user });
    await logAudit(db, {
      storeId: store.id,
      user: context.user,
      access: { isOwner: true, role: "owner" },
      action: "team.remove",
      entityType: "TeamMember",
      entityId: member.id,
      severity: "critical",
      summary: `إزالة ${member.email} من الفريق`,
    });
    await db.TeamMember.delete(member.id);
    return { ok: true };
  });

export const getTeamMember = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ member_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadAccess(context);
    if (!access.isOwner && !access.permissions.includes("team.read") && !access.permissions.includes("*")) {
      throw Object.assign(new Error("لا تملك صلاحية عرض الفريق"), { status: 403 });
    }
    const member = await db.TeamMember.get(data.member_id).catch(() => null);
    if (!member || member.store_id !== store.id) throw Object.assign(new Error("العضو غير موجود"), { status: 404 });
    const activity = await db.TeamActivity.filter(
      { store_id: store.id, member_id: member.id },
      { sort: "-created_date", limit: 40 },
    );
    return {
      member: memberView(member),
      activity: asArray(activity).map((row) => ({
        id: row.id,
        action: row.action,
        details: row.details || "",
        actor_email: row.actor_email || "",
        created_date: row.created_date,
      })),
      is_owner: access.isOwner,
    };
  });

// Per-member order performance: volume, progression, delivered value and
// confirmation success rate, all computed by the database.
export const getTeamPerformance = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, access, store } = await loadAccess(context);
    if (!access.isOwner && !access.permissions.includes("team.read") && !access.permissions.includes("*")) {
      throw Object.assign(new Error("لا تملك صلاحية عرض أداء الفريق"), { status: 403 });
    }
    const round = (value) => Math.round(Number(value) || 0);

    const members = asArray(await db.TeamMember.filter({ store_id: store.id, status: "active" }, { limit: 50 }));
    const [allRows, progressedRows, deliveredRows, failedRows] = await Promise.all([
      db.Order.aggregate({ query: { store_id: store.id }, groupBy: "assigned_to_id" }),
      db.Order.aggregate({
        query: {
          store_id: store.id,
          status: { $in: ["confirmed", "preparing", "shipped", "in_transit", "delivered"] },
        },
        groupBy: "assigned_to_id",
      }),
      db.Order.aggregate({
        query: { store_id: store.id, status: "delivered" },
        groupBy: "assigned_to_id",
        sum: ["total"],
      }),
      db.Order.aggregate({
        query: { store_id: store.id, status: { $in: ["cancelled", "refused", "returned"] } },
        groupBy: "assigned_to_id",
      }),
    ]);

    const index = (res) => {
      const map = {};
      (res?.rows ?? []).forEach((row) => {
        map[row.assigned_to_id || ""] = row;
      });
      return map;
    };
    const all = index(allRows);
    const progressed = index(progressedRows);
    const delivered = index(deliveredRows);
    const failed = index(failedRows);

    const rows = members
      .map((member) => {
        const total = all[member.id]?.count || 0;
        const ok = progressed[member.id]?.count || 0;
        const bad = failed[member.id]?.count || 0;
        const decided = ok + bad;
        return {
          id: member.id,
          name: member.full_name || member.email || "عضو",
          email: member.email || "",
          role: member.role,
          assigned: total,
          progressed: ok,
          failed: bad,
          open: Math.max(0, total - ok - bad),
          delivered_value: round(delivered[member.id]?.sum_total),
          success_rate: decided ? Math.round((ok / decided) * 100) : null,
        };
      })
      .sort((a, b) => b.assigned - a.assigned);

    return {
      rows,
      unassigned: all[""]?.count || 0,
      totals: {
        assigned: rows.reduce((sum, row) => sum + row.assigned, 0),
        delivered_value: rows.reduce((sum, row) => sum + row.delivered_value, 0),
        failed: rows.reduce((sum, row) => sum + row.failed, 0),
      },
    };
  });