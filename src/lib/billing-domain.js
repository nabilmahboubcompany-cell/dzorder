import { DURATIONS } from "./plans.js";

// Accepts either a duration in months (1 / 3 / 6 / 12) or the legacy
// "monthly" | "yearly" value. The prepayment discount is applied here, on the
// server, so a caller can never choose its own price.
export function getBillingQuote(plan, cycleOrMonths = 1) {
  const requested = typeof cycleOrMonths === "number" ? cycleOrMonths : cycleOrMonths === "yearly" ? 12 : 1;
  const duration = DURATIONS.find((item) => item.months === requested) || DURATIONS[0];
  const base = Math.round(Number(plan?.price_monthly) || 0);
  const amount = Math.round((base * duration.months * (100 - duration.discount)) / 100);
  if (amount < 1) throw new Error("سعر دورة الاشتراك غير مهيّأ لهذه الباقة");
  return {
    billing_cycle: duration.months === 12 ? "yearly" : "monthly",
    period_months: duration.months,
    amount,
    discount: duration.discount,
  };
}

export function addCalendarMonths(baseValue, months) {
  const base = new Date(baseValue);
  if (!Number.isFinite(base.getTime())) throw new Error("تاريخ بداية الاشتراك غير صالح");
  const duration = Math.max(1, Math.min(12, Math.trunc(Number(months) || 1)));
  const day = base.getDate();
  const target = new Date(base);
  target.setDate(1);
  target.setMonth(target.getMonth() + duration);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return target;
}

export function getMonthlyQuotaWindow(nowValue = new Date(), periodStartValue) {
  const now = new Date(nowValue);
  if (!Number.isFinite(now.getTime())) throw new Error("تاريخ احتساب الطلبات غير صالح");
  let start = periodStartValue ? new Date(periodStartValue) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  if (!Number.isFinite(start.getTime()) || start > now) {
    start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  }
  let next = addCalendarMonths(start, 1);
  while (next <= now) {
    start = next;
    next = addCalendarMonths(start, 1);
  }
  return { start_at: start.toISOString(), end_at: next.toISOString() };
}

export function getRenewalBase(nowValue, currentPeriodEnd, isActive) {
  const now = new Date(nowValue);
  const end = isActive ? new Date(currentPeriodEnd || 0) : now;
  return Number.isFinite(end.getTime()) && end > now ? end : now;
}