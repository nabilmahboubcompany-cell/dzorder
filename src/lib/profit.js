/** Pure profit maths: the net-profit equation, period ranges and cost rules. */

const round = (value) => Math.round(Number(value) || 0);

export const PERIOD_KEYS = ["today", "7d", "month", "last_month", "custom"];

export const PERIOD_LABELS = {
  today: "اليوم",
  "7d": "آخر 7 أيام",
  month: "هذا الشهر",
  last_month: "الشهر الماضي",
  custom: "مخصص",
};

const toDay = (date) => date.toISOString().slice(0, 10);
const addDays = (day, amount) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDay(date);
};
const diffDays = (from, to) =>
  Math.max(1, Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1);

/**
 * Resolves a reporting window plus the equal-length window right before it,
 * so every figure can be compared with the previous period.
 */
export function periodRange(period, { from, to, now = new Date() } = {}) {
  const today = toDay(now);
  let start = today;
  let end = today;

  if (period === "7d") {
    start = addDays(today, -6);
  } else if (period === "month") {
    start = `${today.slice(0, 7)}-01`;
  } else if (period === "last_month") {
    const firstOfMonth = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    firstOfMonth.setUTCMonth(firstOfMonth.getUTCMonth() - 1);
    start = toDay(firstOfMonth);
    const lastOfMonth = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    lastOfMonth.setUTCDate(0);
    end = toDay(lastOfMonth);
  } else if (period === "custom") {
    start = from || today;
    end = to || today;
    if (start > end) [start, end] = [end, start];
  }

  const days = diffDays(start, end);
  return {
    from: start,
    to: end,
    days,
    previousFrom: addDays(start, -days),
    previousTo: addDays(start, -1),
  };
}

/**
 * Net profit — the one equation the whole money screen relies on:
 * collected − purchase cost − net delivery − returns − ad spend − fixed costs − per-order costs.
 */
export function computeNetProfit({
  collected = 0,
  purchaseCost = 0,
  deliveryPaid = 0,
  deliveryCharged = 0,
  returns = 0,
  adSpend = 0,
  fixedCosts = 0,
  perOrderCosts = 0,
} = {}) {
  const netDelivery = round(deliveryPaid) - round(deliveryCharged);
  const netProfit =
    round(collected) -
    round(purchaseCost) -
    netDelivery -
    round(returns) -
    round(adSpend) -
    round(fixedCosts) -
    round(perOrderCosts);

  return {
    collected: round(collected),
    purchaseCost: round(purchaseCost),
    deliveryPaid: round(deliveryPaid),
    deliveryCharged: round(deliveryCharged),
    netDelivery,
    returns: round(returns),
    adSpend: round(adSpend),
    fixedCosts: round(fixedCosts),
    perOrderCosts: round(perOrderCosts),
    netProfit,
    margin: collected ? Math.round((netProfit / round(collected)) * 1000) / 10 : 0,
  };
}

/** Cost rules applied to one order (packaging, agent commission, COD fee…). */
export function orderCostFromRules(rules, order = {}) {
  const revenue = Number(order.total) || 0;
  const cod = (order.payment_method || "cod") === "cod" ? revenue : 0;
  return (rules || [])
    .filter((rule) => rule && rule.is_active !== false)
    .reduce((sum, rule) => {
      const value = Number(rule.value) || 0;
      if (rule.calc === "percent_cod") return sum + (cod * value) / 100;
      if (rule.calc === "percent_revenue") return sum + (revenue * value) / 100;
      return sum + value;
    }, 0);
}

const FREQUENCY_DAYS = { monthly: 30.4375, quarterly: 91.3125, yearly: 365.25 };

/** The share of recurring fixed costs that belongs to the reporting window. */
export function prorateFixedCosts(costs, { from, to }) {
  const days = diffDays(from, to);
  return (costs || [])
    .filter((cost) => cost && cost.is_active !== false && Number(cost.amount) > 0)
    .reduce((sum, cost) => {
      const start = cost.start_date || "1970-01-01";
      const end = cost.end_date || "9999-12-31";
      const overlapFrom = start > from ? start : from;
      const overlapTo = end < to ? end : to;
      if (overlapFrom > overlapTo) return sum;
      const span = diffDays(overlapFrom, overlapTo);
      const unit = FREQUENCY_DAYS[cost.frequency] || FREQUENCY_DAYS.monthly;
      return sum + (Number(cost.amount) * span) / unit;
    }, 0);
}

/** What one delivered order really leaves before and after advertising. */
export function orderNetProfit({ order, deliveryPaid = 0, perOrderCost = 0, adCostPerDelivered = 0, refund = 0 }) {
  const collected = Number(order?.total) || 0;
  const purchaseCost = Number(order?.cost_total) || 0;
  const netDelivery = Number(deliveryPaid) - (Number(order?.delivery_fee) || 0);
  const beforeAds = collected - purchaseCost - netDelivery - perOrderCost - refund;
  return {
    collected: round(collected),
    purchaseCost: round(purchaseCost),
    netDelivery: round(netDelivery),
    perOrderCost: round(perOrderCost),
    refund: round(refund),
    adCost: round(adCostPerDelivered),
    beforeAds: round(beforeAds),
    afterAds: round(beforeAds - adCostPerDelivered),
  };
}

/** The most you can pay in ads per delivered order and still not lose money. */
export const breakEvenAdCost = ({ price = 0, productCost = 0, deliveryPaid = 0, deliveryCharged = 0, perOrderCost = 0 }) =>
  Math.round((Number(price) || 0) + (Number(deliveryCharged) || 0) - (Number(productCost) || 0) - (Number(deliveryPaid) || 0) - (Number(perOrderCost) || 0));

/**
 * Product study simulator: price + ad cost + expected delivery rate →
 * what stays per delivered order and per day.
 */
export function simulateProductStudy({
  price = 0,
  productCost = 0,
  deliveryPaid = 0,
  deliveryCharged = 0,
  adCostPerConfirmed = 0,
  perOrderCost = 0,
  confirmRate = 100,
  deliveryRate = 100,
  ordersPerDay = 10,
} = {}) {
  const confirmedShare = Math.min(100, Math.max(0, Number(confirmRate) || 0)) / 100;
  const deliveredShare = Math.min(100, Math.max(0, Number(deliveryRate) || 0)) / 100;
  const netDelivery = (Number(deliveryPaid) || 0) - (Number(deliveryCharged) || 0);
  const marginBeforeAds =
    (Number(price) || 0) - (Number(productCost) || 0) - netDelivery - (Number(perOrderCost) || 0);

  // Ad money buys confirmed orders; only delivered ones pay for it.
  const adCostPerDelivered = deliveredShare > 0 ? (Number(adCostPerConfirmed) || 0) / deliveredShare : 0;
  const profitPerDelivered = marginBeforeAds - adCostPerDelivered;
  const deliveredPerDay = (Number(ordersPerDay) || 0) * confirmedShare * deliveredShare;
  const breakEvenPerConfirmed = marginBeforeAds * deliveredShare;

  return {
    netDelivery: Math.round(netDelivery),
    marginBeforeAds: Math.round(marginBeforeAds),
    adCostPerDelivered: Math.round(adCostPerDelivered),
    profitPerDelivered: Math.round(profitPerDelivered),
    deliveredPerDay: Math.round(deliveredPerDay * 10) / 10,
    profitPerDay: Math.round(profitPerDelivered * deliveredPerDay),
    profitPerMonth: Math.round(profitPerDelivered * deliveredPerDay * 30),
    breakEvenPerConfirmed: Math.round(breakEvenPerConfirmed),
    viable: profitPerDelivered > 0,
  };
}