import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { computeNetProfit, orderCostFromRules, periodRange, prorateFixedCosts } from "@/lib/profit";
import { spendInDzd } from "@/lib/fx";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const day = (value) => String(value || "").slice(0, 10);
const PERIODS = ["today", "7d", "month", "last_month", "custom"];

async function storeContext(base44, user) {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "finance.read");
  return { store: access.store, db: base44.asServiceRole.entities };
}

/** Delivered orders, courier costs, refunds and ad spend for one window. */
async function loadWindow(db, store, { from, to }) {
  const fromIso = `${from}T00:00:00.000Z`;
  const toIso = `${to}T23:59:59.999Z`;

  const [orderPage, spendPage, rateRows, fixedRows, ruleRows, refundAgg, createdAgg, accountRows] = await Promise.all([
    db.Order.filter(
      { store_id: store.id, status: "delivered", delivered_at: { $gte: fromIso, $lte: toIso } },
      { sort: "-delivered_at", limit: 1000 },
    ),
    db.AdSpend.filter({ store_id: store.id, spend_date: { $gte: from, $lte: to } }, { limit: 1000 }),
    db.FxRate.filter({ store_id: store.id }, { sort: "-effective_from", limit: 200 }),
    db.FixedCost.filter({ store_id: store.id }, { limit: 200 }),
    db.CostRule.filter({ store_id: store.id, is_active: true }, { limit: 50 }),
    db.LedgerEntry.aggregate({
      query: { store_id: store.id, category: "refund", entry_date: { $gte: from, $lte: to } },
      sum: ["amount"],
    }).catch(() => ({ rows: [] })),
    db.Order.aggregate({
      query: { store_id: store.id, created_date: { $gte: fromIso, $lte: toIso } },
      groupBy: "confirmation_status",
      sum: ["total"],
    }).catch(() => ({ rows: [] })),
    db.AdAccount.filter({ store_id: store.id, is_active: true }, { limit: 20 }).catch(() => []),
  ]);

  const orders = asArray(orderPage);
  const spends = asArray(spendPage);
  const rates = asArray(rateRows);
  const rules = asArray(ruleRows);

  const ids = orders.map((order) => order.id).filter(Boolean);
  const [shipmentPage, itemPage, refundRows] = await Promise.all([
    ids.length
      ? db.Shipment.filter({ store_id: store.id, order_id: { $in: ids } }, { limit: ids.length })
      : Promise.resolve([]),
    ids.length
      ? db.OrderItem.filter({ store_id: store.id, order_id: { $in: ids } }, { limit: Math.min(2000, ids.length * 6) })
      : Promise.resolve([]),
    db.LedgerEntry.filter(
      { store_id: store.id, category: "refund", entry_date: { $gte: from, $lte: to } },
      { limit: 500 },
    ).catch(() => []),
  ]);

  const shipments = asArray(shipmentPage);
  const items = asArray(itemPage);
  const refunds = asArray(refundRows);

  const shipmentByOrder = {};
  shipments.forEach((shipment) => {
    if (shipment.order_id) shipmentByOrder[shipment.order_id] = shipment;
  });
  const refundByOrder = {};
  refunds.forEach((entry) => {
    if (!entry.order_id) return;
    refundByOrder[entry.order_id] = (refundByOrder[entry.order_id] || 0) + round(entry.amount);
  });

  const adSpend = spends.reduce((sum, row) => sum + spendInDzd(row, rates), 0);
  const fixedCosts = prorateFixedCosts(asArray(fixedRows), { from, to });

  const enriched = orders.map((order) => {
    const shipment = shipmentByOrder[order.id];
    const deliveryPaid = round(shipment?.shipping_cost || order.delivery_fee);
    const perOrderCost = orderCostFromRules(rules, order);
    const refund = refundByOrder[order.id] || 0;
    const netDelivery = deliveryPaid - round(order.delivery_fee);
    return {
      order,
      deliveryPaid,
      perOrderCost,
      refund,
      netDelivery,
      beforeAds: round(order.total) - round(order.cost_total) - netDelivery - perOrderCost - refund,
    };
  });

  const deliveredCount = orders.length;
  const adCostPerDelivered = deliveredCount ? Math.round(adSpend / deliveredCount) : 0;
  enriched.forEach((row) => {
    row.adCost = adCostPerDelivered;
    row.afterAds = row.beforeAds - adCostPerDelivered;
  });

  const collected = enriched.reduce((sum, row) => sum + round(row.order.total), 0);
  const purchaseCost = enriched.reduce((sum, row) => sum + round(row.order.cost_total), 0);
  const deliveryPaid = enriched.reduce((sum, row) => sum + row.deliveryPaid, 0);
  const deliveryCharged = enriched.reduce((sum, row) => sum + round(row.order.delivery_fee), 0);
  const perOrderCosts = enriched.reduce((sum, row) => sum + row.perOrderCost, 0);
  const returns = round((refundAgg?.rows ?? []).reduce((sum, row) => sum + round(row.sum_amount), 0));

  const profit = computeNetProfit({
    collected,
    purchaseCost,
    deliveryPaid,
    deliveryCharged,
    returns,
    adSpend,
    fixedCosts: Math.round(fixedCosts),
    perOrderCosts,
  });

  const createdByConfirmation = {};
  (createdAgg?.rows ?? []).forEach((row) => {
    createdByConfirmation[row.confirmation_status || "pending_confirmation"] = row.count || 0;
  });
  const createdTotal = Object.values(createdByConfirmation).reduce((sum, count) => sum + count, 0);
  const confirmed = createdByConfirmation.confirmed || 0;
  const rejected = (createdByConfirmation.rejected || 0) + (createdByConfirmation.no_answer || 0);

  return {
    profit,
    orders: enriched,
    items,
    spends,
    rates,
    rules,
    accounts: asArray(accountRows),
    adCostPerDelivered,
    deliveredCount,
    funnel: {
      createdTotal,
      confirmed,
      rejected,
      delivered: deliveredCount,
      confirmationRate: createdTotal ? Math.round((confirmed / createdTotal) * 1000) / 10 : 0,
      deliveryRate: createdTotal ? Math.round((deliveredCount / createdTotal) * 1000) / 10 : 0,
      rejectRate: createdTotal ? Math.round((rejected / createdTotal) * 1000) / 10 : 0,
    },
  };
}

const changeOf = (current, previous) => {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
};

export const getProfitWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        period: z.enum(PERIODS).optional(),
        from: z.string().max(10).optional().nullable(),
        to: z.string().max(10).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user);
    const period = data?.period || "month";
    const range = periodRange(period, { from: data?.from || undefined, to: data?.to || undefined });

    const [current, previous] = await Promise.all([
      loadWindow(db, store, range),
      loadWindow(db, store, { from: range.previousFrom, to: range.previousTo }),
    ]);

    const ordersByWilaya = new Map();
    const productMap = new Map();
    const itemsByOrder = new Map();
    current.items.forEach((item) => {
      const list = itemsByOrder.get(item.order_id) || [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    });

    const orderRows = current.orders.map((row) => {
      const wilaya = row.order.wilaya_name || "غير محددة";
      const wilayaRow = ordersByWilaya.get(wilaya) || {
        wilaya,
        orders: 0,
        collected: 0,
        purchaseCost: 0,
        netDelivery: 0,
        perOrderCosts: 0,
        beforeAds: 0,
      };
      wilayaRow.orders += 1;
      wilayaRow.collected += round(row.order.total);
      wilayaRow.purchaseCost += round(row.order.cost_total);
      wilayaRow.netDelivery += row.netDelivery;
      wilayaRow.perOrderCosts += row.perOrderCost;
      wilayaRow.beforeAds += row.beforeAds;
      ordersByWilaya.set(wilaya, wilayaRow);

      (itemsByOrder.get(row.order.id) || []).forEach((item) => {
        const key = item.product_id || item.product_name || "غير معروف";
        const product = productMap.get(key) || {
          product_id: item.product_id || "",
          name: item.product_name || "منتج محذوف",
          quantity: 0,
          revenue: 0,
          cost: 0,
          orders: 0,
        };
        const quantity = Number(item.quantity) || 0;
        product.quantity += quantity;
        product.revenue += round(item.line_total ?? quantity * (Number(item.unit_price) || 0));
        product.cost += round((Number(item.cost_price) || 0) * quantity);
        product.orders += 1;
        productMap.set(key, product);
      });

      return {
        id: row.order.id,
        order_number: row.order.order_number || "",
        customer_name: row.order.customer_name || "",
        wilaya: row.order.wilaya_name || "غير محددة",
        delivered_at: day(row.order.delivered_at || row.order.created_date),
        collected: round(row.order.total),
        purchase_cost: round(row.order.cost_total),
        net_delivery: row.netDelivery,
        per_order_cost: row.perOrderCost,
        refund: row.refund,
        ad_cost: row.adCost,
        before_ads: row.beforeAds,
        after_ads: row.afterAds,
      };
    });

    // Campaigns: spend is grouped per platform+campaign+landing page, and only
    // orders that came from that landing page are attributed to it.
    const campaignMap = new Map();
    current.spends.forEach((spend) => {
      const key = `${spend.platform || "other"}|${spend.campaign || "بدون اسم"}|${spend.landing_slug || ""}`;
      const row = campaignMap.get(key) || {
        platform: spend.platform || "other",
        campaign: spend.campaign || "بدون اسم",
        landing_slug: spend.landing_slug || "",
        spend: 0,
        currency: spend.currency || "DZD",
      };
      row.spend += spendInDzd(spend, current.rates);
      campaignMap.set(key, row);
    });
    const campaignRows = [...campaignMap.values()].map((row) => {
      const attributed = row.landing_slug
        ? current.orders.filter((entry) => entry.order.source_page === row.landing_slug)
        : [];
      const collected = attributed.reduce((sum, entry) => sum + round(entry.order.total), 0);
      const purchaseCost = attributed.reduce((sum, entry) => sum + round(entry.order.cost_total), 0);
      const netDelivery = attributed.reduce((sum, entry) => sum + entry.netDelivery, 0);
      const perOrderCosts = attributed.reduce((sum, entry) => sum + entry.perOrderCost, 0);
      const net = collected - purchaseCost - netDelivery - perOrderCosts - row.spend;
      return {
        ...row,
        delivered: row.landing_slug ? attributed.length : null,
        collected,
        purchase_cost: purchaseCost,
        net_profit: row.landing_slug ? net : null,
        cost_per_delivered: row.landing_slug && attributed.length ? Math.round(row.spend / attributed.length) : null,
        roas: row.spend && row.landing_slug ? Math.round((collected / row.spend) * 100) / 100 : null,
      };
    });

    const productRows = [...productMap.values()]
      .map((product) => {
        const unitPrice = product.quantity ? product.revenue / product.quantity : 0;
        const unitCost = product.quantity ? product.cost / product.quantity : 0;
        const avgDelivery = current.deliveredCount
          ? (current.profit.deliveryPaid - current.profit.deliveryCharged) / current.deliveredCount
          : 0;
        const avgRuleCost = current.deliveredCount ? current.profit.perOrderCosts / current.deliveredCount : 0;
        return {
          ...product,
          profit_before_ads: product.revenue - product.cost,
          break_even_ad: Math.max(
            0,
            Math.round(unitPrice - unitCost - avgDelivery - avgRuleCost),
          ),
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const wilayaRows = [...ordersByWilaya.values()].sort((a, b) => b.collected - a.collected);

    const alerts = [];
    if (!current.accounts.length) {
      alerts.push({
        key: "no_ad_account",
        title: "حساب إعلاني غير مربوط",
        detail: "اربط حساب Meta أو TikTok ليُزامَن الإنفاق تلقائياً بدل إدخاله يدوياً.",
        link: "/ads",
      });
    }
    if (current.profit.adSpend === 0 && current.deliveredCount > 0) {
      alerts.push({
        key: "no_ad_spend",
        title: "لا إنفاق إعلاني مسجّل في هذه الفترة",
        detail: "الربح الصافي لا يخصم أي إعلانات، فالأرقام تبدو أفضل من الحقيقة.",
        link: "/ads",
      });
    }
    if (current.profit.fixedCosts === 0) {
      alerts.push({
        key: "no_fixed_costs",
        title: "لا تكاليف ثابتة",
        detail: "أضف الإيجار والرواتب والاشتراكات ليُخصم نصيب الفترة من الربح.",
        link: "/costs",
      });
    }
    const missingCost = current.orders.filter((row) => !(Number(row.order.cost_total) > 0)).length;
    if (missingCost > 0) {
      alerts.push({
        key: "missing_purchase_cost",
        title: `سعر شراء ناقص في ${missingCost} طلب`,
        detail: "طلبات مسلّمة بلا تكلفة سلعة تُظهر ربحاً غير حقيقي. أكمل سعر الشراء للمنتجات.",
        link: "/products",
      });
    }
    const missingRate = current.spends.filter(
      (spend) => (spend.currency || "DZD") !== "DZD" && !spend.amount_dzd,
    ).length;
    if (missingRate > 0) {
      alerts.push({
        key: "missing_fx",
        title: `سعر صرف ناقص لـ ${missingRate} سجل إنفاق`,
        detail: "أضف سعر الصرف بتاريخ سريان يسبق تاريخ الإنفاق ليُحوّل المبلغ للدينار.",
        link: "/fx",
      });
    }

    const comparison = {
      netProfit: current.profit.netProfit - previous.profit.netProfit,
      netProfitPct: changeOf(current.profit.netProfit, previous.profit.netProfit),
      collected: current.profit.collected - previous.profit.collected,
      collectedPct: changeOf(current.profit.collected, previous.profit.collected),
      adSpend: current.profit.adSpend - previous.profit.adSpend,
      adSpendPct: changeOf(current.profit.adSpend, previous.profit.adSpend),
      delivered: current.deliveredCount - previous.deliveredCount,
      deliveredPct: changeOf(current.deliveredCount, previous.deliveredCount),
      previousNetProfit: previous.profit.netProfit,
      previousCollected: previous.profit.collected,
      previousAdSpend: previous.profit.adSpend,
      previousDelivered: previous.deliveredCount,
    };

    return {
      range,
      profit: current.profit,
      previousProfit: previous.profit,
      comparison,
      funnel: current.funnel,
      adCostPerDelivered: current.adCostPerDelivered,
      deliveredCount: current.deliveredCount,
      orders: orderRows,
      campaigns: campaignRows.sort((a, b) => b.spend - a.spend),
      products: productRows,
      wilayas: wilayaRows,
      alerts,
      fixedCostsMonthly: asArray(
        await db.FixedCost.filter({ store_id: store.id, is_active: true }, { limit: 100 }),
      ).reduce((sum, cost) => sum + round(cost.amount) / (cost.frequency === "yearly" ? 12 : cost.frequency === "quarterly" ? 3 : 1), 0),
    };
  });