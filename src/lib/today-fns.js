import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const dayKey = (date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Algiers", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const startIso = (key) => `${key}T00:00:00+01:00`;
const shiftKey = (key, days) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

// لوحة «اليوم مقابل أمس»: أرقام حقيقية من قاعدة البيانات، لا حسابات واجهة.
export const getTodayBoard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return null;
    requirePermission(access, "orders.read");
    const store = access.store;
    const canReadFinance = hasPermission(access, "finance.read");
    const canReadProducts = hasPermission(access, "products.read");

    const today = dayKey(new Date());
    const yesterday = shiftKey(today, -1);
    const tomorrow = shiftKey(today, 1);
    const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const weekAhead = shiftKey(today, 7);
    const myIds = [access.member?.id || "", context.user.id].filter(Boolean);

    const [
      todayOrders, yesterdayOrders, todayDelivered, yesterdayDelivered,
      pendingConfirm, rejected, noAnswer, stalePending,
      tasksRes, shiftsRes, membersRes, lowStockRes, recentOrders,
    ] = await Promise.all([
      db.Order.count({ store_id: store.id, created_date: { $gte: startIso(today) } }),
      db.Order.count({ store_id: store.id, created_date: { $gte: startIso(yesterday), $lt: startIso(today) } }),
      canReadFinance
        ? db.Order.aggregate({ query: { store_id: store.id, status: "delivered", delivered_at: { $gte: startIso(today) } }, sum: ["total"] })
        : Promise.resolve({ rows: [] }),
      canReadFinance
        ? db.Order.aggregate({ query: { store_id: store.id, status: "delivered", delivered_at: { $gte: startIso(yesterday), $lt: startIso(today) } }, sum: ["total"] })
        : Promise.resolve({ rows: [] }),
      db.Order.count({ store_id: store.id, confirmation_status: "pending_confirmation" }),
      db.Order.count({ store_id: store.id, confirmation_status: "rejected" }),
      db.Order.count({ store_id: store.id, confirmation_status: "no_answer" }),
      db.Order.count({ store_id: store.id, confirmation_status: "pending_confirmation", created_date: { $lt: staleBefore } }),
      db.Task.filter({ store_id: store.id, status: { $in: ["todo", "in_progress"] } }, { sort: "due_date", limit: 100 }),
      db.Shift.filter({ store_id: store.id, date: { $gte: today, $lte: weekAhead } }, { sort: "date", limit: 100 }),
      db.TeamMember.filter({ store_id: store.id, status: "active" }, { limit: 50 }),
      canReadProducts
        ? db.Product.filter({ store_id: store.id, is_active: true, track_inventory: true }, { sort: "stock_quantity", limit: 100 })
        : Promise.resolve([]),
      db.Order.filter({ store_id: store.id }, { sort: "-created_date", limit: 5 }),
    ]);

    const tasks = asArray(tasksRes).map((task) => ({
      id: task.id,
      title: task.title,
      due_date: task.due_date || "",
      priority: task.priority || "normal",
      status: task.status || "todo",
      assigned_to_id: task.assigned_to_id || "",
      assigned_to_name: task.assigned_to_name || "",
    }));
    const myTasks = tasks.filter((task) => myIds.includes(task.assigned_to_id) || (!task.assigned_to_id && access.isOwner));
    const dueToday = myTasks.filter((task) => task.due_date && task.due_date.slice(0, 10) <= today);

    const members = asArray(membersRes);
    const shifts = asArray(shiftsRes).map((shift) => ({
      id: shift.id,
      member_id: shift.member_id || "",
      member_name: shift.member_name || members.find((member) => member.id === shift.member_id)?.full_name || "",
      date: shift.date,
      start_time: shift.start_time || "",
      end_time: shift.end_time || "",
      status: shift.status || "scheduled",
    }));
    const todayShifts = shifts.filter((shift) => shift.date === today);

    const lowStock = asArray(lowStockRes)
      .filter((product) => round(product.stock_quantity) <= round(store.low_stock_threshold || 5))
      .slice(0, 6)
      .map((product) => ({
        id: product.id,
        name: product.name,
        stock_quantity: round(product.stock_quantity),
        image_url: product.images?.[0] || "",
      }));

    const revenueToday = round(todayDelivered?.rows?.[0]?.sum_total);
    const revenueYesterday = round(yesterdayDelivered?.rows?.[0]?.sum_total);
    const ordersToday = todayOrders;
    const ordersYesterday = yesterdayOrders;
    const pct = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : now > 0 ? 100 : 0);

    return {
      today,
      is_owner: access.isOwner,
      can_read_finance: canReadFinance,
      comparison: {
        orders: { today: ordersToday, yesterday: ordersYesterday, change: pct(ordersToday, ordersYesterday) },
        revenue: canReadFinance ? { today: revenueToday, yesterday: revenueYesterday, change: pct(revenueToday, revenueYesterday) } : null,
      },
      intervention: {
        total: pendingConfirm + rejected + noAnswer,
        pending_confirm: pendingConfirm,
        rejected,
        no_answer: noAnswer,
        stale: stalePending,
      },
      tasks: {
        pending: tasks.length,
        mine: myTasks.length,
        due_today: dueToday.length,
        overdue: myTasks.filter((task) => task.due_date && task.due_date.slice(0, 10) < today).length,
        list: myTasks.slice(0, 5),
      },
      shifts: { today: todayShifts, upcoming: shifts.filter((shift) => shift.date > today).slice(0, 4), mine: shifts.find((shift) => myIds.includes(shift.member_id)) || null },
      team: members.slice(0, 6).map((member) => ({
        id: member.id,
        name: member.full_name || member.email || "عضو",
        role: member.role,
        shift: todayShifts.find((shift) => shift.member_id === member.id) || null,
      })),
      low_stock: lowStock,
      low_stock_threshold: round(store.low_stock_threshold || 5),
      recent_orders: asArray(recentOrders).map((order) => ({
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        total: round(order.total),
        status: order.status,
        confirmation_status: order.confirmation_status || "",
        created_date: order.created_date,
      })),
    };
  });