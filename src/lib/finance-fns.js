import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const dayKey = (value) => (value ? String(value).slice(0, 10) : "");

const leanEntry = (entry) => ({
  id: entry.id,
  direction: entry.direction || "expense",
  category: entry.category || "other",
  title: entry.title || "",
  amount: round(entry.amount),
  entry_date: entry.entry_date || dayKey(entry.created_date),
  payment_method: entry.payment_method || "cash",
  reference: entry.reference || "",
  notes: entry.notes || "",
  order_id: entry.order_id || "",
  shipment_id: entry.shipment_id || "",
  source: entry.source || "manual",
  settled: entry.settled !== false,
  history: asArray(entry.history),
  created_date: entry.created_date,
});

const groupSum = (rows, keyFn, valueFn) => {
  const map = {};
  rows.forEach((row) => {
    const key = keyFn(row);
    if (!key) return;
    map[key] = (map[key] || 0) + valueFn(row);
  });
  return map;
};

export const getFinanceWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        from: z.string().max(10).optional().nullable(),
        to: z.string().max(10).optional().nullable(),
        direction: z.string().max(10).optional().nullable(),
        category: z.string().max(24).optional().nullable(),
        search: z.string().max(60).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "finance.read");

    const query = { store_id: store.id };
    if (input.direction) query.direction = input.direction;
    if (input.category) query.category = input.category;
    if (input.from || input.to) {
      query.entry_date = {};
      if (input.from) query.entry_date.$gte = input.from;
      if (input.to) query.entry_date.$lte = input.to;
    }
    const term = String(input.search || "").trim();
    if (term) {
      query.$or = [{ title: { $regex: term } }, { reference: { $regex: term } }, { notes: { $regex: term } }];
    }

    const [entryPage, deliveredPage, incomeSettledAgg, incomePendingAgg, expenseAgg, shipmentAgg] = await Promise.all([
      db.LedgerEntry.filter(query, { sort: "-entry_date", limit: 300 }),
      db.Order.filter({ store_id: store.id, status: "delivered" }, { sort: "-delivered_at", limit: 500 }),
      db.LedgerEntry.aggregate({
        query: { store_id: store.id, direction: "income", settled: true },
        groupBy: "category",
        sum: ["amount"],
      }).catch(() => ({ rows: [] })),
      db.LedgerEntry.aggregate({
        query: { store_id: store.id, direction: "income", settled: false },
        groupBy: "category",
        sum: ["amount"],
      }).catch(() => ({ rows: [] })),
      db.LedgerEntry.aggregate({
        query: { store_id: store.id, direction: "expense" },
        groupBy: "category",
        sum: ["amount"],
      }).catch(() => ({ rows: [] })),
      db.Shipment.aggregate({
        query: { store_id: store.id, status: "delivered" },
        groupBy: "delivery_company_name",
        sum: ["cod_amount", "transferred_amount"],
      }).catch(() => ({ rows: [] })),
    ]);

    const entries = asArray(entryPage).map(leanEntry);
    const deliveredOrders = asArray(deliveredPage);

    const sumRows = (rows, field = "sum_amount") =>
      (rows ?? []).reduce((sum, row) => sum + round(row[field]), 0);

    const incomeSettled = sumRows(incomeSettledAgg?.rows);
    const incomePending = sumRows(incomePendingAgg?.rows);
    const expenses = sumRows(expenseAgg?.rows);

    const byCategory = {};
    (incomeSettledAgg?.rows ?? []).forEach((row) => {
      byCategory[row.category] = (byCategory[row.category] || 0) + round(row.sum_amount);
    });
    const expenseByCategory = {};
    (expenseAgg?.rows ?? []).forEach((row) => {
      expenseByCategory[row.category] = (expenseByCategory[row.category] || 0) + round(row.sum_amount);
    });

    const revenueByDay = groupSum(
      deliveredOrders,
      (order) => dayKey(order.delivered_at || order.created_date),
      (order) => round(order.total),
    );
    const expensesByDay = groupSum(entries.filter((entry) => entry.direction === "expense"), (entry) => entry.entry_date, (entry) => entry.amount);
    const costByDay = groupSum(
      deliveredOrders,
      (order) => dayKey(order.delivered_at || order.created_date),
      (order) => round(order.cost_total),
    );

    const dayKeys = [...new Set([...Object.keys(revenueByDay), ...Object.keys(expensesByDay)])]
      .filter(Boolean)
      .sort()
      .slice(-90);

    const monthlyMap = {};
    deliveredOrders.forEach((order) => {
      const key = dayKey(order.delivered_at || order.created_date).slice(0, 7);
      if (!key) return;
      monthlyMap[key] = monthlyMap[key] || { revenue: 0, cost: 0, expenses: 0, orders: 0 };
      monthlyMap[key].revenue += round(order.total);
      monthlyMap[key].cost += round(order.cost_total);
      monthlyMap[key].orders += 1;
    });
    entries
      .filter((entry) => entry.direction === "expense")
      .forEach((entry) => {
        const key = String(entry.entry_date || "").slice(0, 7);
        if (!key) return;
        monthlyMap[key] = monthlyMap[key] || { revenue: 0, cost: 0, expenses: 0, orders: 0 };
        monthlyMap[key].expenses += entry.amount;
      });

    const outstanding = (shipmentAgg?.rows ?? []).map((row) => ({
      company: row.delivery_company_name || "غير محددة",
      cod: round(row.sum_cod_amount),
      transferred: round(row.sum_transferred_amount),
      balance: Math.max(0, round(row.sum_cod_amount) - round(row.sum_transferred_amount)),
    }));

    return {
      entries,
      summary: {
        incomeSettled,
        incomePending,
        expenses,
        cashReceived: incomeSettled,
        realizedProfit: incomeSettled - expenses,
        deliveredOrders: deliveredOrders.length,
        deliveredRevenue: deliveredOrders.reduce((sum, order) => sum + round(order.total), 0),
      },
      byCategory,
      expenseByCategory,
      series: dayKeys.map((date) => ({
        date,
        revenue: revenueByDay[date] || 0,
        expenses: (expensesByDay[date] || 0) + (costByDay[date] || 0),
        cost: costByDay[date] || 0,
        profit: (revenueByDay[date] || 0) - (expensesByDay[date] || 0) - (costByDay[date] || 0),
      })),
      monthly: Object.keys(monthlyMap)
        .sort()
        .slice(-12)
        .map((month) => ({
          month,
          ...monthlyMap[month],
          profit: monthlyMap[month].revenue - monthlyMap[month].cost - monthlyMap[month].expenses,
        })),
      outstanding,
      outstandingTotal: outstanding.reduce((sum, row) => sum + row.balance, 0),
    };
  });

export const saveLedgerEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      direction: z.enum(["income", "expense"]),
      category: z.enum([
        "order_revenue",
        "delivery_collection",
        "refund",
        "product_cost",
        "delivery_fee",
        "ads",
        "operating",
        "other",
      ]),
      title: z.string().min(2).max(120),
      amount: z.number().min(1).max(100000000),
      entry_date: z.string().max(10),
      payment_method: z.enum(["cash", "cod", "ccp", "baridimob", "transfer"]).optional(),
      reference: z.string().max(80).optional().nullable(),
      notes: z.string().max(500).optional().nullable(),
      settled: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "finance.write");

    const author = context.user.full_name || context.user.email || "مستخدم";
    const payload = {
      store_id: store.id,
      direction: data.direction,
      category: data.category,
      title: data.title,
      amount: round(data.amount),
      entry_date: data.entry_date,
      payment_method: data.payment_method || "cash",
      reference: data.reference || "",
      notes: data.notes || "",
      settled: data.settled !== false,
    };

    if (data.id) {
      const existing = await db.LedgerEntry.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("الحركة المالية غير موجودة");

      const changes = [];
      if (round(existing.amount) !== payload.amount) {
        changes.push(`المبلغ: ${round(existing.amount)} ← ${payload.amount}`);
      }
      if ((existing.title || "") !== payload.title) changes.push(`البيان: ${existing.title || "—"} ← ${payload.title}`);
      if ((existing.category || "") !== payload.category) changes.push(`الفئة: ${existing.category} ← ${payload.category}`);
      if ((existing.entry_date || "") !== payload.entry_date) changes.push(`التاريخ: ${existing.entry_date || "—"} ← ${payload.entry_date}`);
      if (existing.direction !== payload.direction) changes.push(`النوع: ${existing.direction} ← ${payload.direction}`);

      const history = [...asArray(existing.history)];
      if (changes.length) {
        history.push(`${new Date().toISOString()} — ${author}: ${changes.join(" | ")}`);
      }
      await db.LedgerEntry.update(existing.id, { ...payload, history });
      return { id: existing.id };
    }

    const created = await db.LedgerEntry.create({
      ...payload,
      source: "manual",
      history: [`${new Date().toISOString()} — ${author}: إنشاء الحركة`],
    });
    return { id: created.id };
  });