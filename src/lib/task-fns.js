import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";
import { logAudit } from "@/lib/audit";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const text = (value, max = 300) => String(value ?? "").trim().slice(0, max);
const dayKey = (date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, access, store: access.store };
}

const myIds = (access, user) => [access.member?.id || "", user.id].filter(Boolean);

const TaskInput = z.object({
  id: z.string().max(64).optional().nullable(),
  title: z.string().min(2).max(160),
  description: z.string().max(2000).optional().default(""),
  assigned_to_id: z.string().max(64).optional().default(""),
  assigned_to_name: z.string().max(80).optional().default(""),
  due_date: z.string().max(20).optional().default(""),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional().default("normal"),
  status: z.enum(["todo", "in_progress", "done", "cancelled"]).optional().default("todo"),
  related_type: z.enum(["none", "order", "product", "customer"]).optional().default("none"),
  related_id: z.string().max(64).optional().default(""),
  related_label: z.string().max(120).optional().default(""),
});

const taskView = (task) => ({
  id: task.id,
  title: task.title,
  description: task.description || "",
  assigned_to_id: task.assigned_to_id || "",
  assigned_to_name: task.assigned_to_name || "",
  created_by_name: task.created_by_name || "",
  due_date: task.due_date || "",
  priority: task.priority || "normal",
  status: task.status || "todo",
  related_type: task.related_type || "none",
  related_id: task.related_id || "",
  related_label: task.related_label || "",
  completed_at: task.completed_at || "",
  created_date: task.created_date,
});

export const listTasks = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ status: z.string().max(20).optional(), assigned_to_id: z.string().max(64).optional() }).optional())
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const query = { store_id: store.id };
    if (data?.status && data.status !== "all") query.status = data.status;
    if (data?.assigned_to_id) query.assigned_to_id = data.assigned_to_id;
    const [tasks, members] = await Promise.all([
      db.Task.filter(query, { sort: "due_date", limit: 200 }),
      db.TeamMember.filter({ store_id: store.id, status: "active" }, { limit: 50 }),
    ]);
    return {
      tasks: asArray(tasks).map(taskView),
      members: asArray(members).map((member) => ({ id: member.id, name: member.full_name || member.email || "عضو" })),
    };
  });

export const saveTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(TaskInput)
  .handler(async ({ data, context }) => {
    const { db, access, store } = await storeContext(context);
    const payload = {
      store_id: store.id,
      title: text(data.title, 160),
      description: text(data.description, 2000),
      assigned_to_id: data.assigned_to_id || "",
      assigned_to_name: text(data.assigned_to_name, 80),
      due_date: text(data.due_date, 20),
      priority: data.priority || "normal",
      status: data.status || "todo",
      related_type: data.related_type || "none",
      related_id: data.related_id || "",
      related_label: text(data.related_label, 120),
      created_by_name: context.user.full_name || context.user.email || "",
    };
    if (payload.status === "done") payload.completed_at = new Date().toISOString();

    if (data.id) {
      const existing = await db.Task.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw Object.assign(new Error("المهمة غير موجودة"), { status: 404 });
      const saved = await db.Task.update(existing.id, payload);
      return { task: taskView(saved) };
    }

    const saved = await db.Task.create(payload);
    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "task.create", entityType: "Task", entityId: saved.id,
      summary: `مهمة جديدة: ${payload.title}`,
    });
    return { task: taskView(saved) };
  });

export const updateTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ task_id: z.string().min(1).max(64), status: z.enum(["todo", "in_progress", "done", "cancelled"]) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const task = await db.Task.get(data.task_id).catch(() => null);
    if (!task || task.store_id !== store.id) throw Object.assign(new Error("المهمة غير موجودة"), { status: 404 });
    const updated = await db.Task.update(task.id, {
      status: data.status,
      completed_at: data.status === "done" ? new Date().toISOString() : "",
    });
    return { task: taskView(updated) };
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ task_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const task = await db.Task.get(data.task_id).catch(() => null);
    if (!task || task.store_id !== store.id) throw Object.assign(new Error("المهمة غير موجودة"), { status: 404 });
    await db.Task.delete(task.id);
    return { ok: true };
  });

// لوحة «عملي اليوم»: مهامي المستحقة والمتأخرة، وردية اليوم، وما ينتظرني من طلبات.
export const getMyDay = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, access, store } = await storeContext(context);
    const today = dayKey(new Date());
    const ids = myIds(access, context.user);
    const weekAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [tasksRes, shiftsRes, membersRes, toConfirm, shipped, historyRes] = await Promise.all([
      db.Task.filter({ store_id: store.id, status: { $in: ["todo", "in_progress"] } }, { sort: "due_date", limit: 200 }),
      db.Shift.filter({ store_id: store.id, date: { $gte: today, $lte: weekAhead } }, { sort: "date", limit: 200 }),
      db.TeamMember.filter({ store_id: store.id, status: "active" }, { limit: 50 }),
      db.Order.count({ store_id: store.id, confirmation_status: "pending_confirmation" }),
      db.Order.count({ store_id: store.id, delivery_status: { $in: ["shipped", "in_transit"] } }),
      db.OrderStatusHistory.filter({ store_id: store.id }, { sort: "-created_date", limit: 6 }),
    ]);

    const tasks = asArray(tasksRes).map(taskView);
    const mine = tasks.filter((task) => ids.includes(task.assigned_to_id) || (!task.assigned_to_id && access.isOwner));
    const dueToday = mine.filter((task) => task.due_date && task.due_date.slice(0, 10) <= today);
    const overdue = mine.filter((task) => task.due_date && task.due_date.slice(0, 10) < today);

    const shifts = asArray(shiftsRes).map((shift) => ({
      id: shift.id,
      member_id: shift.member_id || "",
      member_name: shift.member_name || "",
      date: shift.date,
      start_time: shift.start_time || "",
      end_time: shift.end_time || "",
      role_label: shift.role_label || "",
      note: shift.note || "",
      status: shift.status || "scheduled",
    }));
    const myShift = shifts.find((shift) => shift.member_id && ids.includes(shift.member_id)) || null;

    return {
      today,
      is_owner: access.isOwner,
      role_label: access.isOwner ? "المالك" : access.role,
      my_tasks: mine,
      due_today: dueToday,
      overdue: overdue,
      tasks_today: tasks.filter((task) => task.due_date?.slice(0, 10) === today),
      my_shift: myShift,
      shifts,
      members: asArray(membersRes).map((member) => ({ id: member.id, name: member.full_name || member.email || "عضو" })),
      pending: { to_confirm: toConfirm, shipped },
      activity: asArray(historyRes).map((row) => ({
        id: row.id,
        description: row.description || row.note || "",
        to_value: row.to_value || row.to_status || "",
        track: row.track || "status",
        created_date: row.created_date,
      })),
    };
  });

const ShiftInput = z.object({
  id: z.string().max(64).optional().nullable(),
  member_id: z.string().max(64).optional().default(""),
  member_name: z.string().max(80).optional().default(""),
  date: z.string().min(8).max(20),
  start_time: z.string().max(8).optional().default("09:00"),
  end_time: z.string().max(8).optional().default("17:00"),
  role_label: z.string().max(60).optional().default(""),
  note: z.string().max(300).optional().default(""),
  status: z.enum(["scheduled", "done", "missed"]).optional().default("scheduled"),
});

export const saveShift = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ShiftInput)
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const payload = {
      store_id: store.id,
      member_id: data.member_id || "",
      member_name: text(data.member_name, 80),
      date: data.date,
      start_time: data.start_time || "09:00",
      end_time: data.end_time || "17:00",
      role_label: text(data.role_label, 60),
      note: text(data.note, 300),
      status: data.status || "scheduled",
    };
    if (data.id) {
      const existing = await db.Shift.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw Object.assign(new Error("الوردية غير موجودة"), { status: 404 });
      const saved = await db.Shift.update(existing.id, payload);
      return { shift: saved };
    }
    const saved = await db.Shift.create(payload);
    return { shift: saved };
  });

export const deleteShift = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ shift_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const shift = await db.Shift.get(data.shift_id).catch(() => null);
    if (!shift || shift.store_id !== store.id) throw Object.assign(new Error("الوردية غير موجودة"), { status: 404 });
    await db.Shift.delete(shift.id);
    return { ok: true };
  });