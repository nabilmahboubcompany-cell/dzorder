import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const day = (value) => String(value || "").slice(0, 10);
const addDays = (value, amount) => {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};

async function storeContext(base44, user, permission = "finance.read") {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { store: access.store, db: base44.asServiceRole.entities };
}

const FREQUENCY_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };

/** Next due dates of a recurring cost inside the horizon, counted from `from`. */
function nextOccurrences(cost, from, horizonDays) {
  const step = FREQUENCY_MONTHS[cost.frequency] || 1;
  const start = day(cost.start_date) || from;
  const limit = addDays(from, horizonDays);
  const out = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  // Walk forward in whole months from the cost's start date.
  let guard = 0;
  while (cursor.toISOString().slice(0, 10) <= limit && guard < 240) {
    const due = cursor.toISOString().slice(0, 10);
    const inWindow = due >= from && (!cost.end_date || due <= day(cost.end_date));
    if (inWindow) out.push(due);
    cursor.setUTCMonth(cursor.getUTCMonth() + step);
    guard += 1;
  }
  return out;
}

export const getCostsWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user);

    const [fixedPage, rulePage, ratePage, deliveredAgg] = await Promise.all([
      db.FixedCost.filter({ store_id: store.id }, { sort: "-amount", limit: 200 }),
      db.CostRule.filter({ store_id: store.id }, { limit: 100 }),
      db.FxRate.filter({ store_id: store.id }, { sort: "-effective_from", limit: 200 }),
      db.Order.aggregate({
        query: {
          store_id: store.id,
          status: "delivered",
          delivered_at: { $gte: `${addDays(day(new Date().toISOString()), -30)}T00:00:00.000Z` },
        },
        sum: ["total"],
      }).catch(() => ({ rows: [] })),
    ]);

    const fixedCosts = asArray(fixedPage);
    const rules = asArray(rulePage);
    const rates = asArray(ratePage);
    const today = day(new Date().toISOString());
    const monthlyFixed = fixedCosts
      .filter((cost) => cost.is_active !== false)
      .reduce((sum, cost) => sum + round(cost.amount) / (FREQUENCY_MONTHS[cost.frequency] || 1), 0);

    const upcoming = [7, 30, 90].map((horizon) => {
      const items = [];
      fixedCosts
        .filter((cost) => cost.is_active !== false)
        .forEach((cost) => {
          nextOccurrences(cost, today, horizon).forEach((due) => {
            items.push({ kind: "fixed", title: cost.title, amount: round(cost.amount), due, category: cost.category || "other" });
          });
        });
      const total = items.reduce((sum, item) => sum + item.amount, 0);
      return { horizon, total, items: items.sort((a, b) => (a.due < b.due ? -1 : 1)) };
    });

    const delivered30 = (deliveredAgg?.rows ?? []).reduce((sum, row) => sum + (row.count || 0), 0);
    const perOrderEstimate = rules
      .filter((rule) => rule.is_active !== false)
      .reduce((sum, rule) => sum + (rule.calc === "per_order" ? round(rule.value) : 0), 0);

    return {
      fixedCosts: fixedCosts.map((cost) => ({
        id: cost.id,
        title: cost.title || "",
        amount: round(cost.amount),
        frequency: cost.frequency || "monthly",
        category: cost.category || "other",
        start_date: cost.start_date || "",
        end_date: cost.end_date || "",
        is_active: cost.is_active !== false,
        note: cost.note || "",
      })),
      rules: rules.map((rule) => ({
        id: rule.id,
        name: rule.name || "",
        type: rule.type || "packaging",
        calc: rule.calc || "per_order",
        value: Number(rule.value) || 0,
        is_active: rule.is_active !== false,
        note: rule.note || "",
      })),
      rates: rates.map((rate) => ({
        id: rate.id,
        currency: rate.currency || "USD",
        rate: Number(rate.rate) || 0,
        effective_from: rate.effective_from || "",
        note: rate.note || "",
      })),
      monthlyFixed: Math.round(monthlyFixed),
      upcoming,
      delivered30,
      perOrderEstimate,
    };
  });

export const saveFixedCost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      title: z.string().min(2).max(120),
      amount: z.number().min(0).max(100000000),
      frequency: z.enum(["monthly", "quarterly", "yearly"]).optional(),
      category: z.enum(["rent", "salaries", "subscriptions", "internet", "other"]).optional(),
      start_date: z.string().max(10).optional().nullable(),
      end_date: z.string().max(10).optional().nullable(),
      is_active: z.boolean().optional(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const payload = {
      store_id: store.id,
      title: data.title,
      amount: round(data.amount),
      frequency: data.frequency || "monthly",
      category: data.category || "other",
      start_date: data.start_date || day(new Date().toISOString()),
      end_date: data.end_date || "",
      is_active: data.is_active !== false,
      note: data.note || "",
    };
    if (data.id) {
      const existing = await db.FixedCost.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("التكلفة غير موجودة");
      await db.FixedCost.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.FixedCost.create(payload);
    return { id: created.id };
  });

export const deleteFixedCost = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const existing = await db.FixedCost.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) throw new Error("التكلفة غير موجودة");
    await db.FixedCost.delete(data.id);
    return { ok: true };
  });

export const saveCostRule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(120),
      type: z.enum(["packaging", "agent_commission", "cod_fee", "other"]).optional(),
      calc: z.enum(["per_order", "percent_cod", "percent_revenue"]).optional(),
      value: z.number().min(0).max(1000000),
      is_active: z.boolean().optional(),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const payload = {
      store_id: store.id,
      name: data.name,
      type: data.type || "packaging",
      calc: data.calc || "per_order",
      value: Number(data.value) || 0,
      is_active: data.is_active !== false,
      note: data.note || "",
    };
    if (data.id) {
      const existing = await db.CostRule.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("القاعدة غير موجودة");
      await db.CostRule.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.CostRule.create(payload);
    return { id: created.id };
  });

export const deleteCostRule = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const existing = await db.CostRule.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) throw new Error("القاعدة غير موجودة");
    await db.CostRule.delete(data.id);
    return { ok: true };
  });

export const saveFxRate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      currency: z.enum(["USD", "EUR", "GBP"]),
      rate: z.number().min(0.0001).max(100000),
      effective_from: z.string().min(10).max(10),
      note: z.string().max(300).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const payload = {
      store_id: store.id,
      currency: data.currency,
      rate: Number(data.rate),
      effective_from: data.effective_from,
      note: data.note || "",
    };
    if (data.id) {
      const existing = await db.FxRate.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("سعر الصرف غير موجود");
      await db.FxRate.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.FxRate.create(payload);
    return { id: created.id };
  });

export const deleteFxRate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const existing = await db.FxRate.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) throw new Error("سعر الصرف غير موجود");
    await db.FxRate.delete(data.id);
    return { ok: true };
  });