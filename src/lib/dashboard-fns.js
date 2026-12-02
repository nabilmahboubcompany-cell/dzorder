import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const safe = async (task, fallback) => {
  try {
    return await task();
  } catch {
    return fallback;
  }
};

const RANGE_VALUES = ["today", "yesterday", "7d", "30d", "90d", "month", "custom"];

async function loadStore(base44, user) {
  return resolveStoreAccess(base44, user);
}

const dayKey = (date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

const startIso = (key) => `${key}T00:00:00+01:00`;

const shiftKey = (key, days) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

function resolveRange(range, from, to) {
  const today = dayKey(new Date());
  let startKey = shiftKey(today, -29);
  let endKey = today;
  let endIso = null;

  if (range === "today") startKey = today;
  else if (range === "yesterday") {
    startKey = shiftKey(today, -1);
    endKey = startKey;
    endIso = startIso(today);
  } else if (range === "7d") startKey = shiftKey(today, -6);
  else if (range === "90d") startKey = shiftKey(today, -89);
  else if (range === "month") startKey = `${today.slice(0, 7)}-01`;
  else if (range === "custom") {
    startKey = from || shiftKey(today, -29);
    endKey = to || today;
    endIso = startIso(shiftKey(endKey, 1));
  }

  return { start: startIso(startKey), end: endIso, startKey, endKey };
}

export const getDashboardOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        range: z.enum(RANGE_VALUES).optional(),
        from: z.string().max(10).optional().nullable(),
        to: z.string().max(10).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const range = input.range || "30d";
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await loadStore(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "orders.read");
    const canReadFinance = hasPermission(access, "finance.read");
    const canReadProducts = hasPermission(access, "products.read");
    const canReadCustomers = hasPermission(access, "customers.read");

    const { start, end, startKey, endKey } = resolveRange(range, input.from, input.to);
    const today = dayKey(new Date());

    const orderQuery = { store_id: store.id, created_date: { $gte: start } };
    if (end) orderQuery.created_date.$lt = end;

    const weekStart = startIso(shiftKey(today, -7));

    const [
      ordersRes,
      expensesRes,
      lowStockRes,
      recentCustomers,
      activity,
      todayCount,
      monthCount,
      weekOrdersRes,
      visitCount,
      cartCount,
      pendingConfirmCount,
      lateCount,
      returnsCount,
    ] = await Promise.all([
        db.Order.filter(orderQuery, { sort: "-created_date", limit: 500 }),
        canReadFinance
          ? db.LedgerEntry.filter(
              { store_id: store.id, direction: "expense", entry_date: { $gte: startKey } },
              { limit: 500 },
            )
          : Promise.resolve([]),
        canReadProducts
          ? db.Product.filter({ store_id: store.id, is_active: true }, { limit: 200 })
          : Promise.resolve([]),
        canReadCustomers
          ? db.Customer.filter({ store_id: store.id }, { sort: "-created_date", limit: 5 })
          : Promise.resolve([]),
        db.OrderStatusHistory.filter({ store_id: store.id }, { sort: "-created_date", limit: 10 }),
        db.Order.count({ store_id: store.id, created_date: { $gte: startIso(today) } }),
        db.Order.count({ store_id: store.id, created_date: { $gte: startIso(`${today.slice(0, 7)}-01`) } }),
        db.Order.filter({ store_id: store.id, created_date: { $gte: weekStart } }, { sort: "-created_date", limit: 500 }),
        safe(() => db.FunnelSession.count({ store_id: store.id, event: "view", created_date: { $gte: start } }), 0),
        safe(() => db.AbandonedCart.count({ store_id: store.id, created_date: { $gte: start } }), 0),
        db.Order.count({ store_id: store.id, status: { $in: ["new", "pending"] } }),
        db.Order.count({
          store_id: store.id,
          status: { $in: ["new", "pending"] },
          created_date: { $lt: startIso(shiftKey(today, -2)) },
        }),
        db.Order.count({ store_id: store.id, status: { $in: ["returned", "refused"] } }),
      ]);

    const orders = asArray(ordersRes);
    const expenses = asArray(expensesRes);

    const byStatus = {};
    orders.forEach((order) => {
      const entry = byStatus[order.status] || { count: 0, total: 0, cost: 0 };
      entry.count += 1;
      entry.total += round(order.total);
      entry.cost += round(order.cost_total);
      byStatus[order.status] = entry;
    });
    const countOf = (keys) => keys.reduce((sum, key) => sum + (byStatus[key]?.count || 0), 0);
    const sumOf = (keys) => keys.reduce((sum, key) => sum + (byStatus[key]?.total || 0), 0);
    const costOf = (keys) => keys.reduce((sum, key) => sum + (byStatus[key]?.cost || 0), 0);

    const deliveredCount = countOf(["delivered"]);
    const cancelledCount = countOf(["cancelled", "refused", "returned"]);
    const ordersCount = orders.length;
    const revenue = canReadFinance ? sumOf(["delivered"]) : null;
    const expectedRevenue = canReadFinance ? sumOf(["confirmed", "preparing", "shipped", "in_transit"]) : null;
    const expensesTotal = canReadFinance ? expenses.reduce((sum, expense) => sum + round(expense.amount), 0) : null;
    const profit = canReadFinance ? revenue - costOf(["delivered"]) - expensesTotal : null;

    // Daily series (orders + delivered revenue) for the selected window.
    const seriesMap = {};
    for (let key = startKey; key <= endKey; key = shiftKey(key, 1)) {
      seriesMap[key] = { date: key, label: `${key.slice(8, 10)}/${key.slice(5, 7)}`, orders: 0, confirmed: 0, delivered: 0, revenue: 0 };
      if (Object.keys(seriesMap).length >= 92) break;
    }
    const confirmedStatusList = ["confirmed", "preparing", "shipped", "in_transit", "delivered"];
    orders.forEach((order) => {
      const key = dayKey(new Date(order.created_date));
      const bucket = seriesMap[key];
      if (!bucket) return;
      bucket.orders += 1;
      if (confirmedStatusList.includes(order.status)) bucket.confirmed += 1;
      if (order.status === "delivered") {
        bucket.delivered += 1;
        bucket.revenue += round(order.total);
      }
    });

    // Best sellers inside the window, from real order lines.
    let topProducts = [];
    try {
      const rows = await db.OrderItem.aggregate({
        query: { store_id: store.id, created_date: { $gte: start } },
        groupBy: "product_name",
        sum: ["quantity", "line_total"],
      });
      topProducts = (rows?.rows ?? [])
        .map((row) => ({
          name: row.product_name || "—",
          quantity: round(row.sum_quantity),
          revenue: canReadFinance ? round(row.sum_line_total) : null,
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    } catch {
      topProducts = [];
    }

    const threshold = store.low_stock_threshold ?? 5;
    const products = asArray(lowStockRes);
    const lowStockAll = products.filter((product) => round(product.stock_quantity) <= threshold);
    const lowStock = lowStockAll
      .sort((a, b) => round(a.stock_quantity) - round(b.stock_quantity))
      .slice(0, 6)
      .map((product) => ({
        id: product.id,
        name: product.name,
        stock_quantity: round(product.stock_quantity),
        image_url: product.images?.[0] || "",
      }));

    // Orders by wilaya inside the selected window (from the loaded page, no extra query).
    const wilayaMap = {};
    orders.forEach((order) => {
      const name = order.wilaya_name || "غير محددة";
      const entry = wilayaMap[name] || { name, orders: 0, total: 0 };
      entry.orders += 1;
      entry.total += round(order.total);
      wilayaMap[name] = entry;
    });
    const byWilaya = Object.values(wilayaMap)
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 8);

    // Conversion funnel for the window: visits → carts → orders → confirmed → delivered.
    const funnel = [
      { key: "visits", label: "زيارة", value: round(visitCount) },
      { key: "carts", label: "سلة", value: round(cartCount) },
      { key: "orders", label: "طلب", value: ordersCount },
      { key: "confirmed", label: "تأكيد", value: countOf(["confirmed", "preparing", "shipped", "in_transit", "delivered"]) },
      { key: "delivered", label: "تسليم", value: deliveredCount },
    ];

    // Today vs yesterday indicators, each with a 7-day sparkline.
    const expenseByDay = {};
    const adsByDay = {};
    expenses.forEach((expense) => {
      const key = String(expense.entry_date || "").slice(0, 10);
      if (!key) return;
      expenseByDay[key] = (expenseByDay[key] || 0) + round(expense.amount);
      if (expense.category === "ads") adsByDay[key] = (adsByDay[key] || 0) + round(expense.amount);
    });

    const dayKeys = Array.from({ length: 7 }, (_, index) => shiftKey(today, index - 6));
    const emptyBucket = () => ({ orders: 0, confirmed: 0, delivered: 0, revenue: 0, cost: 0, expenses: 0 });
    const dayStats = {};
    dayKeys.forEach((key) => {
      dayStats[key] = { ...emptyBucket(), expenses: expenseByDay[key] || 0 };
    });

    const confirmedStatuses = ["confirmed", "preparing", "shipped", "in_transit", "delivered"];
    asArray(weekOrdersRes).forEach((order) => {
      const bucket = dayStats[dayKey(new Date(order.created_date))];
      if (!bucket) return;
      bucket.orders += 1;
      if (confirmedStatuses.includes(order.status) || order.confirmation_status === "confirmed") bucket.confirmed += 1;
      if (order.status === "delivered") {
        bucket.delivered += 1;
        bucket.revenue += round(order.total);
        bucket.cost += round(order.cost_total);
      }
    });

    const rate = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
    const statOf = (bucket) => ({
      orders: bucket.orders,
      revenue: bucket.revenue,
      aov: bucket.delivered ? Math.round(bucket.revenue / bucket.delivered) : 0,
      profit: bucket.revenue - bucket.cost - bucket.expenses,
      confirmRate: rate(bucket.confirmed, bucket.orders),
      deliveryRate: rate(bucket.delivered, bucket.orders),
    });

    const todayStat = statOf(dayStats[today] || emptyBucket());
    const yesterdayStat = statOf(dayStats[shiftKey(today, -1)] || emptyBucket());
    const deltaOf = (current, previous) => {
      if (previous > 0) return Math.round(((current - previous) / previous) * 100);
      return current > 0 ? null : 0;
    };
    const sparkOf = (key) => dayKeys.map((day) => statOf(dayStats[day] || emptyBucket())[key]);
    const financeValue = (value) => (canReadFinance ? value : null);

    // تكلفة الإعلان لكل طلب مسلّم — تُحسب من مصاريف تصنيف «إعلانات» فقط.
    const adCostOf = (key) => {
      const day = dayStats[key] || emptyBucket();
      const spend = adsByDay[key] || 0;
      return day.delivered > 0 ? Math.round(spend / day.delivered) : null;
    };
    const todayAdCost = adCostOf(today);
    const yesterdayAdCost = adCostOf(shiftKey(today, -1));

    const kpis = [
      {
        key: "orders",
        label: "طلبات اليوم",
        format: "number",
        better: "up",
        value: todayStat.orders,
        previous: yesterdayStat.orders,
        delta: deltaOf(todayStat.orders, yesterdayStat.orders),
        spark: sparkOf("orders"),
      },
      {
        key: "confirmation",
        label: "معدل التأكيد",
        format: "percent",
        better: "up",
        value: todayStat.confirmRate,
        previous: yesterdayStat.confirmRate,
        delta: deltaOf(todayStat.confirmRate, yesterdayStat.confirmRate),
        spark: sparkOf("confirmRate"),
      },
      {
        key: "delivery",
        label: "معدل التسليم",
        format: "percent",
        better: "up",
        value: todayStat.deliveryRate,
        previous: yesterdayStat.deliveryRate,
        delta: deltaOf(todayStat.deliveryRate, yesterdayStat.deliveryRate),
        spark: sparkOf("deliveryRate"),
      },
      {
        key: "profit",
        label: "صافي الربح",
        format: "money",
        better: "up",
        value: financeValue(todayStat.profit),
        previous: financeValue(yesterdayStat.profit),
        delta: financeValue(deltaOf(todayStat.profit, yesterdayStat.profit)),
        spark: canReadFinance ? sparkOf("profit") : [],
      },
      {
        key: "adCost",
        label: "تكلفة الإعلان لكل طلب مسلّم",
        format: "money",
        better: "down",
        value: financeValue(todayAdCost),
        previous: financeValue(yesterdayAdCost),
        delta: financeValue(
          todayAdCost === null || yesterdayAdCost === null
            ? null
            : deltaOf(todayAdCost, yesterdayAdCost),
        ),
        spark: canReadFinance ? dayKeys.map((key) => adCostOf(key) || 0) : [],
      },
      {
        key: "stockAlerts",
        label: "تنبيهات المخزون",
        format: "number",
        better: "down",
        value: lowStockAll.length,
        previous: null,
        delta: null,
        spark: [],
        to: "/inventory",
      },
    ];

    return {
      can_read_finance: canReadFinance,
      store: { id: store.id, name: store.name, slug: store.slug },
      range: { start, end, startKey, endKey },
      kpis,
      kpi_meta: { today, compare: shiftKey(today, -1) },
      products_count: products.length,
      low_stock_total: lowStockAll.length,
      byWilaya,
      funnel,
      needsAction: {
        pending: round(pendingConfirmCount),
        late: round(lateCount),
        lowStock: lowStock.length,
        returns: round(returnsCount),
      },
      totals: {
        orders: ordersCount,
        todayOrders: todayCount,
        monthOrders: monthCount,
        delivered: deliveredCount,
        confirmed: countOf(["confirmed", "preparing"]),
        pending: countOf(["new", "pending"]),
        inDelivery: countOf(["shipped", "in_transit"]),
        cancelled: cancelledCount,
        revenue,
        expectedRevenue,
        expenses: expensesTotal,
        profit,
        avgOrderValue: canReadFinance && deliveredCount ? Math.round(revenue / deliveredCount) : null,
        conversion: ordersCount ? Math.round((deliveredCount / ordersCount) * 100) : 0,
        cancelRate: ordersCount ? Math.round((cancelledCount / ordersCount) * 100) : 0,
      },
      series: Object.values(seriesMap).map((item) => canReadFinance ? item : { ...item, revenue: null }),
      topProducts,
      lowStock,
      outOfStock: products.filter((product) => round(product.stock_quantity) <= 0).length,
      recentOrders: orders.slice(0, 6).map((order) => ({
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        total: round(order.total),
        status: order.status,
        created_date: order.created_date,
      })),
      recentCustomers: canReadCustomers ? asArray(recentCustomers).map((customer) => ({
        id: customer.id,
        full_name: customer.full_name,
        phone: customer.phone,
        wilaya_name: customer.wilaya_name || "",
        orders_count: customer.orders_count || 0,
      })) : [],
      activity: asArray(activity).map((entry) => ({
        id: entry.id,
        order_id: entry.order_id,
        to_status: entry.to_status,
        note: entry.note,
        created_date: entry.created_date,
      })),
    };
  });