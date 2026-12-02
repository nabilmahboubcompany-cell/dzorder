/** Conversion of foreign-currency ad spend to DZD using the rate of the spend day. */

export const FX_CURRENCIES = ["USD", "EUR", "GBP"];

export const normalizeDay = (value) => String(value || "").slice(0, 10);

/** Latest rate whose effective date is on or before `date` (rates apply from that day on). */
export function pickRateForDate(rates, currency, date) {
  const day = normalizeDay(date);
  if (!currency || currency === "DZD") return null;
  const usable = (rates || []).filter(
    (rate) =>
      rate &&
      rate.currency === currency &&
      Number(rate.rate) > 0 &&
      normalizeDay(rate.effective_from) &&
      normalizeDay(rate.effective_from) <= day,
  );
  if (usable.length === 0) return null;
  return usable.sort((a, b) => (normalizeDay(a.effective_from) < normalizeDay(b.effective_from) ? 1 : -1))[0];
}

/**
 * Converts an amount to DZD. A missing rate is never guessed: it returns
 * `missing: true` so the caller can surface the gap instead of inventing money.
 */
export function convertToDzd({ amount, currency, date, rates }) {
  const value = Number(amount) || 0;
  if (!currency || currency === "DZD") {
    return { amount_dzd: Math.round(value), rate: 1, missing: false };
  }
  const rate = pickRateForDate(rates, currency, date);
  if (!rate) return { amount_dzd: 0, rate: 0, missing: true };
  return { amount_dzd: Math.round(value * Number(rate.rate)), rate: Number(rate.rate), missing: false };
}

/** DZD value of a spend row, whatever its stored currency. */
export const spendInDzd = (row, rates) => {
  if (!row) return 0;
  const currency = row.currency || "DZD";
  if (currency === "DZD") return Math.round(Number(row.amount_dzd || row.amount) || 0);
  if (row.amount_dzd) return Math.round(Number(row.amount_dzd));
  return convertToDzd({ amount: row.amount, currency, date: row.spend_date, rates }).amount_dzd;
};