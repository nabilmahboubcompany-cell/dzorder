import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { TEAM_ROLE_OPTIONS, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { listAudit, logAudit } from "@/lib/audit";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const INVITE_DAYS = 7;

async function ownerContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  if (!access.isOwner) throw Object.assign(new Error("إدارة الفريق للمالك فقط"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, store: access.store, access };
}

const roleLabel = (role) => TEAM_ROLE_OPTIONS.find((item) => item.value === role)?.label || role;

const tokenMember = async (db, token) => {
  if (!token) return null;
  const rows = asArray(await db.TeamMember.filter({ invite_token: token }, { limit: 1 }));
  return rows[0] || null;
};

const tokenExpired = (member) =>
  Boolean(member.invite_expires_at && new Date(member.invite_expires_at).getTime() < Date.now());

// رابط دعوة مرتبط ببريد العضو: رمز صالح لأسبوع، يُلغى بعد القبول.
export const createInviteLink = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ member_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store, access } = await ownerContext(context);
    const member = await db.TeamMember.get(data.member_id).catch(() => null);
    if (!member || member.store_id !== store.id) throw Object.assign(new Error("العضو غير موجود"), { status: 404 });
    if (member.status === "active") throw new Error("العضو نشط بالفعل، لا حاجة لرابط دعوة");

    const token = `inv_${crypto.randomUUID().replace(/-/g, "").slice(0, 32)}`;
    const expires = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await db.TeamMember.update(member.id, { invite_token: token, invite_expires_at: expires });

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "team.invite_link", entityType: "TeamMember", entityId: member.id,
      summary: `إنشاء رابط دعوة لـ ${member.email}`,
    });

    return { token, expires_at: expires, path: `/join/${token}` };
  });

export const revokeInviteLink = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ member_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store, access } = await ownerContext(context);
    const member = await db.TeamMember.get(data.member_id).catch(() => null);
    if (!member || member.store_id !== store.id) throw Object.assign(new Error("العضو غير موجود"), { status: 404 });
    await db.TeamMember.update(member.id, { invite_token: "", invite_expires_at: "" });
    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "team.invite_revoke", entityType: "TeamMember", entityId: member.id,
      summary: `إلغاء رابط دعوة ${member.email}`,
    });
    return { ok: true };
  });

export const getInvitePreview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ token: z.string().min(8).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const member = await tokenMember(db, data.token);
    if (!member) return { valid: false, reason: "الرابط غير صالح أو تم استخدامه مسبقاً." };
    if (member.status === "suspended") return { valid: false, reason: "تم إيقاف هذا العضو." };
    if (tokenExpired(member)) return { valid: false, reason: "انتهت صلاحية رابط الدعوة. اطلب من المالك رابطاً جديداً." };
    const store = await db.Store.get(member.store_id).catch(() => null);
    return {
      valid: true,
      store_name: store?.name || "متجر",
      store_slug: store?.slug || "",
      email: member.email || "",
      role: member.role,
      role_label: roleLabel(member.role),
      already_active: member.status === "active",
      email_matches: String(member.email || "").toLowerCase() === String(context.user.email || "").toLowerCase(),
    };
  });

export const acceptInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ token: z.string().min(8).max(80) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const member = await tokenMember(db, data.token);
    if (!member) throw new Error("الرابط غير صالح أو تم استخدامه مسبقاً.");
    if (member.status === "suspended") throw new Error("تم إيقاف هذا العضو.");
    if (tokenExpired(member)) throw new Error("انتهت صلاحية رابط الدعوة.");
    const emailMatches = String(member.email || "").toLowerCase() === String(context.user.email || "").toLowerCase();
    if (!emailMatches) throw new Error("هذه الدعوة مرتبطة ببريد إلكتروني آخر. سجّل الدخول بالبريد المدعو.");

    const existing = await resolveStoreAccess(base44, context.user);
    if (existing.isOwner && existing.store && existing.store.id !== member.store_id) {
      throw new Error("لديك متجر خاص بالفعل. لا يمكن الانضمام لفريق متجر آخر بنفس الحساب.");
    }

    await db.TeamMember.update(member.id, {
      user_id: context.user.id,
      status: "active",
      joined_at: member.joined_at || new Date().toISOString(),
      invite_token: "",
      invite_expires_at: "",
    });
    await db.User.update(context.user.id, { store_id: member.store_id }).catch(() => {});

    await db.TeamActivity.create({
      store_id: member.store_id,
      member_id: member.id,
      member_name: member.full_name || member.email || "",
      member_email: member.email || "",
      action: "join",
      details: "انضم عبر رابط الدعوة",
      actor_email: context.user.email || "",
    }).catch(() => {});

    await logAudit(db, {
      storeId: member.store_id, user: context.user,
      access: { isOwner: false, role: member.role },
      action: "team.join", entityType: "TeamMember", entityId: member.id,
      summary: `${context.user.email} انضم للفريق عبر رابط الدعوة`,
    });

    return { store_id: member.store_id, role: member.role };
  });

export const listTeamAudit = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(1).max(200).optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    if (!access.isOwner) requirePermission(access, "team.read");
    return { rows: await listAudit(base44.asServiceRole.entities, access.store.id, { limit: data?.limit || 100 }) };
  });