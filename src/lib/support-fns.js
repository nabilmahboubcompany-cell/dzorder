import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const isAdmin = (user) => user?.role === "admin";
const now = () => new Date().toISOString();

export const TICKET_CATEGORY_LABELS = {
  technical: "مشكلة تقنية",
  orders: "مشكلة في الطلبات",
  payment: "مشكلة في الدفع",
  subscription: "مشكلة في الاشتراك",
  delivery: "مشكلة في التوصيل",
  account: "مشكلة في الحساب",
  other: "أخرى",
};

async function notifyOnce(db, payload) {
  if (payload.event_key) {
    const existing = asArray(
      await db.Notification.filter({ store_id: payload.store_id, event_key: payload.event_key }, { limit: 1 }),
    )[0];
    if (existing) return existing;
  }
  return db.Notification.create(payload);
}

const messageView = (message) => ({
  id: message.id,
  body: message.body,
  author_name: message.author_name || (message.author_role === "admin" ? "فريق الدعم" : "البائع"),
  author_role: message.author_role || "seller",
  is_internal: !!message.is_internal,
  attachments: message.attachments || [],
  created_date: message.created_date,
});

const ticketView = (ticket) => ({
  id: ticket.id,
  ticket_number: ticket.ticket_number || "",
  subject: ticket.subject,
  category: ticket.category || "other",
  category_label: TICKET_CATEGORY_LABELS[ticket.category] || "أخرى",
  status: ticket.status || "open",
  priority: ticket.priority || "normal",
  store_name: ticket.store_name || "",
  assigned_to_name: ticket.assigned_to_name || "",
  created_by_email: ticket.created_by_email || "",
  last_message_at: ticket.last_message_at || ticket.created_date,
  created_date: ticket.created_date,
  unread: !!ticket.unread_for_seller,
});

async function requireStore(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, access, store: access.store };
}

export const listMyTickets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db } = await requireStore(context);
    const rows = asArray(
      await db.SupportTicket.filter(
        {
          $or: [{ requester_id: context.user.id }, { created_by_id: context.user.id }],
        },
        { sort: "-last_message_at", limit: 100 },
      ),
    );
    return {
      tickets: rows.map(ticketView),
      open_count: rows.filter((ticket) => ["open", "in_progress", "waiting_seller"].includes(ticket.status)).length,
    };
  });

export const countMyUnreadTickets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole.entities;
    return db.SupportTicket.count({ requester_id: context.user.id, unread_for_seller: true });
  });

export const createTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      category: z.enum(["technical", "orders", "payment", "subscription", "delivery", "account", "other"]),
      subject: z.string().min(3).max(140),
      description: z.string().min(10).max(4000),
      attachments: z.array(z.string().max(500)).max(3).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireStore(context);
    const stamp = `${new Date().getFullYear()}${String(Date.now()).slice(-6)}`;
    const ticket = await db.SupportTicket.create({
      store_id: store.id,
      store_name: store.name,
      ticket_number: `SUP-${stamp}`,
      category: data.category,
      subject: data.subject.trim(),
      message: data.description.trim(),
      attachments: data.attachments || [],
      status: "open",
      priority: "normal",
      requester_id: context.user.id,
      created_by_email: context.user.email || "",
      last_message_at: now(),
      unread_for_admin: true,
      unread_for_seller: false,
    });

    await db.SupportMessage.create({
      ticket_id: ticket.id,
      store_id: store.id,
      author_id: context.user.id,
      author_name: context.user.full_name || store.owner_name || "البائع",
      author_email: context.user.email || "",
      author_role: "seller",
      body: data.description.trim(),
      attachments: data.attachments || [],
      is_internal: false,
    });

    await notifyOnce(db, {
      store_id: "platform",
      title: `تذكرة دعم جديدة من ${store.name}`,
      message: `${data.subject.trim()} — ${TICKET_CATEGORY_LABELS[data.category]}`,
      type: "announcement",
      link: "/admin/tickets",
      event_key: `ticket-created-${ticket.id}`,
    });

    return { id: ticket.id, ticket_number: ticket.ticket_number };
  });

export const getTicket = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const ticket = await db.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("التذكرة غير موجودة"), { status: 404 });
    const allowed = ticket.requester_id === context.user.id || ticket.created_by_id === context.user.id || isAdmin(context.user);
    if (!allowed) throw Object.assign(new Error("غير مصرح بعرض هذه التذكرة"), { status: 403 });

    const rows = asArray(
      await db.SupportMessage.filter({ ticket_id: ticket.id }, { sort: "created_date", limit: 200 }),
    );
    const visible = isAdmin(context.user) ? rows : rows.filter((message) => !message.is_internal);

    if (ticket.unread_for_seller) {
      await db.SupportTicket.update(ticket.id, { unread_for_seller: false }).catch(() => {});
    }

    return {
      ticket: { ...ticketView(ticket), message: ticket.message, attachments: ticket.attachments || [] },
      messages: visible.map(messageView),
    };
  });

export const replyTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      body: z.string().min(1).max(4000),
      attachments: z.array(z.string().max(500)).max(3).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const ticket = await db.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("التذكرة غير موجودة"), { status: 404 });
    if (ticket.requester_id !== context.user.id && ticket.created_by_id !== context.user.id) {
      throw Object.assign(new Error("غير مصرح بالرد على هذه التذكرة"), { status: 403 });
    }
    if (ticket.status === "closed") throw new Error("التذكرة مغلقة. اطلب من الدعم إعادة فتحها أو أنشئ تذكرة جديدة.");

    const message = await db.SupportMessage.create({
      ticket_id: ticket.id,
      store_id: ticket.store_id,
      author_id: context.user.id,
      author_name: context.user.full_name || "البائع",
      author_email: context.user.email || "",
      author_role: "seller",
      body: data.body.trim(),
      attachments: data.attachments || [],
      is_internal: false,
    });

    await db.SupportTicket.update(ticket.id, {
      status: "in_progress",
      last_message_at: now(),
      unread_for_admin: true,
      unread_for_seller: false,
    });

    await notifyOnce(db, {
      store_id: "platform",
      title: `رد جديد على تذكرة ${ticket.ticket_number || ""}`.trim(),
      message: `${ticket.store_name || ""} — ${data.body.trim().slice(0, 120)}`,
      type: "announcement",
      link: `/admin/tickets/${ticket.id}`,
      event_key: `ticket-reply-${message.id}`,
    });

    return { ok: true };
  });

export const closeTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const ticket = await db.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("التذكرة غير موجودة"), { status: 404 });
    if (ticket.requester_id !== context.user.id && ticket.created_by_id !== context.user.id) {
      throw Object.assign(new Error("غير مصرح"), { status: 403 });
    }
    await db.SupportTicket.update(ticket.id, {
      status: "closed",
      unread_for_seller: false,
      unread_for_admin: false,
      last_message_at: now(),
    });
    return { ok: true };
  });

// --- Platform administration -------------------------------------------------

async function requireAdmin(context) {
  if (!isAdmin(context.user)) throw Object.assign(new Error("هذه الصفحة للإدارة فقط"), { status: 403 });
  return context.getBase44().asServiceRole.entities;
}

export const listAdminTickets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        status: z.string().max(30).optional(),
        category: z.string().max(30).optional(),
        search: z.string().max(80).optional(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context);
    const query = {};
    if (data?.status) query.status = data.status;
    if (data?.category) query.category = data.category;
    if (data?.search) {
      query.$or = [
        { subject: { $regex: data.search } },
        { ticket_number: { $regex: data.search } },
        { store_name: { $regex: data.search } },
        { created_by_email: { $regex: data.search } },
      ];
    }
    const rows = asArray(await db.SupportTicket.filter(query, { sort: "-last_message_at", limit: 100 }));
    const groupRows = (await db.SupportTicket.aggregate({ query: {}, groupBy: "status" }))?.rows ?? [];
    const counts = {};
    groupRows.forEach((row) => {
      counts[row.status] = row.count;
    });
    return { tickets: rows.map(ticketView), counts };
  });

export const getAdminTicket = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context);
    const ticket = await db.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("التذكرة غير موجودة"), { status: 404 });

    const [messages, admins] = await Promise.all([
      db.SupportMessage.filter({ ticket_id: ticket.id }, { sort: "created_date", limit: 200 }),
      db.User.filter({ role: "admin" }, { limit: 20 }).catch(() => []),
    ]);

    await db.SupportTicket.update(ticket.id, { unread_for_admin: false }).catch(() => {});

    return {
      ticket: { ...ticketView(ticket), message: ticket.message, attachments: ticket.attachments || [], assigned_to_email: ticket.assigned_to_email || "" },
      messages: asArray(messages).map(messageView),
      admins: asArray(admins).map((admin) => ({ id: admin.id, name: admin.full_name || admin.email, email: admin.email })),
    };
  });

export const replyAdminTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      body: z.string().min(1).max(4000),
      is_internal: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = await requireAdmin(context);
    const ticket = await db.SupportTicket.get(data.id).catch(() => null);
    if (!ticket) throw Object.assign(new Error("التذكرة غير موجودة"), { status: 404 });

    const message = await db.SupportMessage.create({
      ticket_id: ticket.id,
      store_id: ticket.store_id,
      author_id: context.user.id,
      author_name: context.user.full_name || "فريق الدعم",
      author_email: context.user.email || "",
      author_role: "admin",
      body: data.body.trim(),
      is_internal: !!data.is_internal,
    });

    if (data.is_internal) return { ok: true, internal: true };

    await db.SupportTicket.update(ticket.id, {
      status: "waiting_seller",
      last_message_at: now(),
      unread_for_seller: true,
      unread_for_admin: false,
    });

    const notification = await notifyOnce(db, {
      store_id: ticket.store_id,
      title: `رد فريق الدعم على تذكرة ${ticket.ticket_number || ""}`.trim(),
      message: data.body.trim().slice(0, 160),
      type: "support_reply",
      link: `/support/${ticket.id}`,
      recipient_email: ticket.created_by_email || "",
      event_key: `support-reply-${message.id}`,
    });

    let emailStatus = "skipped";
    if (ticket.created_by_email) {
      const prefs = asArray(
        await db.NotificationPreference.filter(
          { store_id: ticket.store_id, user_email: ticket.created_by_email },
          { limit: 1 },
        ),
      )[0];
      if (prefs?.email_enabled) {
        try {
          await base44.asServiceRole.integrations.Core.SendEmail({
            to: ticket.created_by_email,
            from_name: "DzOrder",
            subject: `رد جديد على تذكرة الدعم ${ticket.ticket_number || ""}`.trim(),
            body: `مرحباً،\n\nرد فريق الدعم على تذكرتك:\n\n${data.body.trim()}\n\nتابع التذكرة من لوحة التحكم > الدعم.`,
          });
          emailStatus = "sent";
        } catch {
          emailStatus = "failed";
        }
      }
    }
    if (notification?.id) {
      await db.Notification.update(notification.id, { email_status: emailStatus }).catch(() => {});
    }

    return { ok: true, email_status: emailStatus };
  });

export const setAdminTicketStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["open", "in_progress", "waiting_seller", "resolved", "closed"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context);
    const patch = { status: data.status, last_message_at: now() };
    if (["resolved", "closed"].includes(data.status)) {
      patch.unread_for_seller = false;
      patch.unread_for_admin = false;
    }
    await db.SupportTicket.update(data.id, patch);
    return { ok: true };
  });

export const assignAdminTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), admin_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context);
    const admin = await db.User.get(data.admin_id).catch(() => null);
    if (!admin || admin.role !== "admin") throw new Error("المسؤول غير موجود");
    await db.SupportTicket.update(data.id, {
      assigned_to_id: admin.id,
      assigned_to_name: admin.full_name || admin.email,
      assigned_to_email: admin.email,
      status: "in_progress",
    });
    await db.SupportMessage.create({
      ticket_id: data.id,
      store_id: "platform",
      author_id: context.user.id,
      author_name: context.user.full_name || "الإدارة",
      author_email: context.user.email || "",
      author_role: "system",
      body: `تم إسناد التذكرة إلى ${admin.full_name || admin.email}`,
      is_internal: true,
    });
    return { ok: true };
  });

export const countAdminUnreadTickets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (!isAdmin(context.user)) return 0;
    const db = context.getBase44().asServiceRole.entities;
    return db.SupportTicket.count({ unread_for_admin: true });
  });