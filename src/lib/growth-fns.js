import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { convertToDzd } from "@/lib/fx";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "").slice(-9);

async function storeContext(base44, user, permission) {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  if (permission) requirePermission(access, permission);
  return { access, store: access.store, db: base44.asServiceRole.entities };
}

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------- ads & profit

export const getAdsOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ days: z.number().int().min(7).max(365).default(30) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.read");
    const sinceDate = new Date(Date.now() - data.days * DAY_MS);
    const sinceIso = sinceDate.toISOString();

    const [spendRows, statusRows] = await Promise.all([
      db.AdSpend.filter({ store_id: store.id }, { sort: "-spend_date", limit: 500 }),
      db.Order.aggregate({
        query: { store_id: store.id, created_date: { $gte: sinceIso } },
        groupBy: "status",
        sum: ["total", "cost_total"],
      }),
    ]);

    const spends = asArray(spendRows).filter((row) => !row.spend_date || row.spend_date >= sinceDate.toISOString().slice(0, 10));
    const totalSpend = spends.reduce((sum, row) => sum + round(row.amount), 0);

    const byStatus = {};
    (statusRows?.rows ?? []).forEach((row) => {
      byStatus[row.status] = { count: row.count || 0, total: round(row.sum_total), cost: round(row.sum_cost_total) };
    });
    const pick = (keys) => keys.reduce(
      (acc, key) => ({
        count: acc.count + (byStatus[key]?.count || 0),
        total: acc.total + (byStatus[key]?.total || 0),
        cost: acc.cost + (byStatus[key]?.cost || 0),
      }),
      { count: 0, total: 0, cost: 0 },
    );

    const delivered = pick(["delivered"]);
    const lost = pick(["returned", "refused"]);
    const netProfit = delivered.total - delivered.cost - lost.total - totalSpend;
    const costPerDelivered = delivered.count ? Math.round(totalSpend / delivered.count) : 0;

    // Campaigns are grouped from the spend records; a campaign can be tied to a
    // landing page, so its delivered orders are counted from that page only.
    const groups = new Map();
    spends.forEach((row) => {
      const key = `${row.platform}|${row.campaign}|${row.landing_slug || ""}`;
      const current = groups.get(key) || {
        platform: row.platform || "other",
        campaign: row.campaign || "بدون اسم",
        landing_slug: row.landing_slug || "",
        spend: 0,
      };
      current.spend += round(row.amount);
      groups.set(key, current);
    });

    const campaigns = [];
    for (const group of [...groups.values()].sort((a, b) => b.spend - a.spend).slice(0, 12)) {
      let deliveredCount = null;
      if (group.landing_slug) {
        deliveredCount = await db.Order.count({
          store_id: store.id,
          status: "delivered",
          source_page: group.landing_slug,
          created_date: { $gte: sinceIso },
        });
      }
      campaigns.push({
        ...group,
        delivered: deliveredCount,
        cost_per_delivered: deliveredCount ? Math.round(group.spend / deliveredCount) : null,
      });
    }

    return {
      days: data.days,
      spend: totalSpend,
      revenue: delivered.total,
      goodsCost: delivered.cost,
      lostRevenue: lost.total,
      deliveredCount: delivered.count,
      lostCount: lost.count,
      costPerDelivered,
      netProfit,
      roas: totalSpend ? Math.round((delivered.total / totalSpend) * 100) / 100 : 0,
      campaigns,
    };
  });

export const listAdSpend = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.read");
    const rows = asArray(await db.AdSpend.filter({ store_id: store.id }, { sort: "-spend_date", limit: 60 }));
    return rows.map((row) => ({
      id: row.id,
      platform: row.platform || "other",
      campaign: row.campaign || "",
      adset: row.adset || "",
      amount: round(row.amount),
      spend_date: row.spend_date || "",
      landing_slug: row.landing_slug || "",
      notes: row.notes || "",
    }));
  });

export const listLandingOptions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.read");
    const rows = asArray(await db.ProductLanding.filter({ store_id: store.id }, { limit: 100 }));
    return rows.map((row) => ({
      id: row.id,
      name: row.headline || row.slug,
      slug: row.slug,
      product_id: row.product_id || "",
      product_name: row.product_name || "",
    }));
  });

export const saveAdSpend = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      platform: z.enum(["meta", "tiktok", "snapchat", "google", "other"]),
      campaign: z.string().min(1).max(80),
      adset: z.string().max(80).optional().default(""),
      amount: z.number().min(0).max(1_000_000_000),
      currency: z.enum(["DZD", "USD", "EUR", "GBP"]).optional(),
      spend_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      landing_slug: z.string().max(200).optional().default(""),
      notes: z.string().max(300).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");

    if (data.landing_slug) {
      const landing = asArray(await db.ProductLanding.filter({ store_id: store.id, slug: data.landing_slug }, { limit: 1 }))[0];
      if (!landing) throw Object.assign(new Error("صفحة الهبوط المحددة غير موجودة في متجرك"), { status: 400 });
    }

    // Foreign spend is converted with the exchange rate of its own day; a
    // missing rate stops the save instead of recording a fake dinar amount.
    const currency = data.currency || "DZD";
    let amountDzd = round(data.amount);
    let fxRate = 1;
    if (currency !== "DZD") {
      const rates = asArray(await db.FxRate.filter({ store_id: store.id }, { limit: 200 }));
      const converted = convertToDzd({ amount: data.amount, currency, date: data.spend_date, rates });
      if (converted.missing) {
        throw Object.assign(
          new Error(`لا يوجد سعر صرف لـ ${currency} بتاريخ ${data.spend_date}. أضفه من صفحة أسعار الصرف.`),
          { status: 400 },
        );
      }
      amountDzd = converted.amount_dzd;
      fxRate = converted.rate;
    }

    const payload = {
      store_id: store.id,
      platform: data.platform,
      campaign: data.campaign.trim(),
      adset: data.adset.trim(),
      amount: amountDzd,
      currency,
      amount_dzd: amountDzd,
      fx_rate: fxRate,
      spend_date: data.spend_date,
      landing_slug: data.landing_slug,
      notes: data.notes.trim(),
      source: "manual",
    };

    if (data.id) {
      const existing = await db.AdSpend.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) {
        throw Object.assign(new Error("السجل غير موجود"), { status: 404 });
      }
      await db.AdSpend.update(data.id, payload);
      return { id: data.id };
    }

    const created = await db.AdSpend.create(payload);
    return { id: created.id };
  });

export const deleteAdSpend = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "finance.write");
    const existing = await db.AdSpend.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("السجل غير موجود"), { status: 404 });
    }
    await db.AdSpend.delete(data.id);
    return { ok: true };
  });

// ---------------------------------------------------------------- order risk

export const getRiskOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "orders.read");

    const sinceWeek = new Date(Date.now() - 7 * DAY_MS).toISOString();
    const [blockedRows, recentRows, statusRows] = await Promise.all([
      db.BlockedCustomer.filter({ store_id: store.id }, { sort: "-created_date", limit: 100 }),
      db.Order.filter({ store_id: store.id, created_date: { $gte: sinceWeek } }, { sort: "-created_date", limit: 300 }),
      db.Order.aggregate({ query: { store_id: store.id }, groupBy: "status" }),
    ]);

    const counts = {};
    (statusRows?.rows ?? []).forEach((row) => { counts[row.status] = row.count || 0; });
    const returnedCount = (counts.returned || 0) + (counts.refused || 0);
    const deliveredCount = counts.delivered || 0;
    const shippedBase = deliveredCount + returnedCount;
    const returnRate = shippedBase ? Math.round((returnedCount / shippedBase) * 100) : 0;

    const groups = new Map();
    asArray(recentRows).forEach((order) => {
      const phone = digits(order.phone);
      if (!phone) return;
      const group = groups.get(phone) || { phone, customer_name: "", orders: 0, open: 0, returned: 0, last: "", total: 0 };
      group.orders += 1;
      group.customer_name = group.customer_name || order.customer_name || "";
      group.total += round(order.total);
      if (!group.last || order.created_date > group.last) group.last = order.created_date;
      if (["new", "pending", "confirmed", "preparing"].includes(order.status)) group.open += 1;
      if (["returned", "refused"].includes(order.status)) group.returned += 1;
      groups.set(phone, group);
    });

    const list = [...groups.values()];
    const duplicateOrders = list.filter((row) => row.orders > 1).reduce((sum, row) => sum + (row.orders - 1), 0);
    const suspicious = list
      .filter((row) => row.orders > 1 || row.returned > 0)
      .sort((a, b) => b.returned - a.returned || b.orders - a.orders)
      .slice(0, 25)
      .map((row) => ({
        ...row,
        reason: row.returned > 0 ? "سجل إرجاع" : "طلبات متكررة",
      }));

    return {
      returnRate,
      duplicateOrders,
      blocked: asArray(blockedRows).map((row) => ({
        id: row.id,
        phone: row.phone,
        customer_name: row.customer_name || "",
        reason: row.reason || "",
        created_date: row.created_date,
      })),
      suspicious,
    };
  });

export const blockCustomer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      phone: z.string().min(8).max(20),
      customer_name: z.string().max(80).optional().default(""),
      reason: z.string().max(200).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "orders.write");
    const phone = digits(data.phone);
    if (phone.length < 9) throw Object.assign(new Error("رقم الهاتف غير صالح"), { status: 400 });

    const existing = asArray(await db.BlockedCustomer.filter({ store_id: store.id, phone }, { limit: 1 }))[0];
    if (existing) return { id: existing.id, already: true };

    const created = await db.BlockedCustomer.create({
      store_id: store.id,
      phone,
      customer_name: data.customer_name.trim(),
      reason: data.reason.trim(),
      blocked_by: context.user.full_name || context.user.email || "",
    });
    return { id: created.id, already: false };
  });

export const unblockCustomer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "orders.write");
    const existing = await db.BlockedCustomer.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("السجل غير موجود"), { status: 404 });
    }
    await db.BlockedCustomer.delete(data.id);
    return { ok: true };
  });

// ---------------------------------------------------------------- sales channels

const newToken = () => {
  const bytes = new Uint8Array(18);
  (globalThis.crypto?.getRandomValues?.(bytes)) || bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const listChannels = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const [channelRows, inboundRows] = await Promise.all([
      db.ChannelConnection.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 }),
      db.ChannelInbound.aggregate({ query: { store_id: store.id }, groupBy: "channel_id" }),
    ]);
    const counts = {};
    (inboundRows?.rows ?? []).forEach((row) => { counts[row.channel_id] = row.count || 0; });

    return asArray(channelRows).map((row) => ({
      id: row.id,
      provider: row.provider || "custom",
      label: row.label || "",
      status: row.status || "active",
      orders_count: counts[row.id] ?? round(row.orders_count),
      last_order_at: row.last_order_at || "",
      last_error: row.last_error || "",
      created_date: row.created_date,
    }));
  });

export const createChannel = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      provider: z.enum(["shopify", "youcan", "ayor", "woocommerce", "sheets", "custom"]),
      label: z.string().min(2).max(60),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const count = await db.ChannelConnection.count({ store_id: store.id });
    if (count >= 10) throw Object.assign(new Error("الحد الأقصى 10 قنوات لكل متجر"), { status: 400 });

    const token = newToken();
    const created = await db.ChannelConnection.create({
      store_id: store.id,
      provider: data.provider,
      label: data.label.trim(),
      status: "active",
      ingest_token: token,
      orders_count: 0,
    });
    return { id: created.id, token };
  });

export const revealChannelToken = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.ChannelConnection.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("القناة غير موجودة"), { status: 404 });
    }
    if (!existing.ingest_token) throw Object.assign(new Error("لا يوجد رمز لهذه القناة، أنشئ رابطاً جديداً"), { status: 400 });
    return { token: existing.ingest_token };
  });

export const rotateChannelToken = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.ChannelConnection.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("القناة غير موجودة"), { status: 404 });
    }
    const token = newToken();
    await db.ChannelConnection.update(data.id, { ingest_token: token, status: "active", last_error: "" });
    return { token };
  });

export const setChannelStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["active", "paused"]) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.ChannelConnection.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("القناة غير موجودة"), { status: 404 });
    }
    await db.ChannelConnection.update(data.id, { status: data.status });
    return { ok: true };
  });

export const deleteChannel = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.ChannelConnection.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("القناة غير موجودة"), { status: 404 });
    }
    await db.ChannelInbound.deleteMany({ store_id: store.id, channel_id: data.id });
    await db.ChannelConnection.delete(data.id);
    return { ok: true };
  });

// ---------------------------------------------------------------- A/B experiments

export const listExperiments = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const [rows, landingRows, pageRows] = await Promise.all([
      db.LandingExperiment.filter({ store_id: store.id }, { sort: "-created_date", limit: 20 }),
      db.ProductLanding.filter({ store_id: store.id }, { limit: 100 }),
      db.Order.aggregate({ query: { store_id: store.id }, groupBy: "source_page" }),
    ]);

    const ordersBySlug = {};
    (pageRows?.rows ?? []).forEach((row) => { if (row.source_page) ordersBySlug[row.source_page] = row.count || 0; });

    return {
      experiments: asArray(rows).map((row) => {
        const viewsA = round(row.views_a);
        const viewsB = round(row.views_b);
        const ordersA = ordersBySlug[row.slug_a] || 0;
        const ordersB = ordersBySlug[row.slug_b] || 0;
        return {
          id: row.id,
          name: row.name,
          status: row.status || "draft",
          product_id: row.product_id || "",
          slug_a: row.slug_a,
          slug_b: row.slug_b,
          split: round(row.split) || 50,
          views_a: viewsA,
          views_b: viewsB,
          orders_a: ordersA,
          orders_b: ordersB,
          rate_a: viewsA ? Math.round((ordersA / viewsA) * 1000) / 10 : 0,
          rate_b: viewsB ? Math.round((ordersB / viewsB) * 1000) / 10 : 0,
          winner: row.winner || "none",
          started_at: row.started_at || "",
        };
      }),
      landings: asArray(landingRows).map((row) => ({
        id: row.id,
        name: row.headline || row.slug,
        slug: row.slug,
        product_id: row.product_id || "",
        product_name: row.product_name || "",
      })),
    };
  });

export const createExperiment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      slug_a: z.string().min(1).max(200),
      slug_b: z.string().min(1).max(200),
      split: z.number().int().min(10).max(90).default(50),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    if (data.slug_a === data.slug_b) throw Object.assign(new Error("اختر صفحتين مختلفتين"), { status: 400 });

    const [landingA, landingB] = await Promise.all([
      asArray(await db.ProductLanding.filter({ store_id: store.id, slug: data.slug_a }, { limit: 1 }))[0],
      asArray(await db.ProductLanding.filter({ store_id: store.id, slug: data.slug_b }, { limit: 1 }))[0],
    ]);
    if (!landingA || !landingB) throw Object.assign(new Error("إحدى الصفحتين غير موجودة في متجرك"), { status: 400 });
    if (landingA.product_id !== landingB.product_id) {
      throw Object.assign(new Error("الصفحتان يجب أن تكونا لنفس المنتج"), { status: 400 });
    }

    const running = asArray(await db.LandingExperiment.filter({ store_id: store.id, status: "running" }, { limit: 10 }));
    if (running.some((row) => row.slug_a === data.slug_a || row.slug_b === data.slug_a)) {
      throw Object.assign(new Error("هذه الصفحة مستخدمة في تجربة جارية"), { status: 409 });
    }

    const created = await db.LandingExperiment.create({
      store_id: store.id,
      name: data.name.trim(),
      product_id: landingA.product_id,
      slug_a: data.slug_a,
      slug_b: data.slug_b,
      split: data.split,
      status: "draft",
      views_a: 0,
      views_b: 0,
      winner: "none",
    });
    return { id: created.id };
  });

export const setExperimentStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["running", "stopped"]) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.LandingExperiment.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("التجربة غير موجودة"), { status: 404 });
    }
    const patch = { status: data.status };
    if (data.status === "running") patch.started_at = new Date().toISOString();
    else patch.ended_at = new Date().toISOString();
    await db.LandingExperiment.update(data.id, patch);
    return { ok: true };
  });

export const deleteExperiment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const { store, db } = await storeContext(base44, context.user, "store.manage");
    const existing = await db.LandingExperiment.get(data.id).catch(() => null);
    if (!existing || existing.store_id !== store.id) {
      throw Object.assign(new Error("التجربة غير موجودة"), { status: 404 });
    }
    await db.LandingExperiment.delete(data.id);
    return { ok: true };
  });

// Public: the landing page asks which variant a visitor should see.
export const resolveExperimentVariant = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(200) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const [byA, byB] = await Promise.all([
      db.LandingExperiment.filter({ slug_a: data.slug, status: "running" }, { limit: 1 }),
      db.LandingExperiment.filter({ slug_b: data.slug, status: "running" }, { limit: 1 }),
    ]);
    const experimentA = asArray(byA)[0];
    const experimentB = asArray(byB)[0];
    const experiment = experimentA || experimentB;
    if (!experiment) return null;
    return {
      experiment_id: experiment.id,
      variant: experimentA ? "a" : "b",
      slug_a: experiment.slug_a,
      slug_b: experiment.slug_b,
      split: round(experiment.split) || 50,
    };
  });

export const trackExperimentView = createServerFn({ method: "POST" })
  .validator(z.object({ experiment_id: z.string().min(1).max(64), variant: z.enum(["a", "b"]) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    await db.LandingExperiment.updateMany(
      { id: data.experiment_id, status: "running" },
      { $inc: data.variant === "b" ? { views_b: 1 } : { views_a: 1 } },
    );
    return { ok: true };
  });