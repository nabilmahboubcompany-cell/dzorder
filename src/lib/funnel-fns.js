import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { resolveDocument, landingDefaultDocument, definitionsFor } from "@/lib/theme-sections";
import { sanitizeBlocks } from "@/lib/landing-blocks";
import { publicProduct, publicStore } from "@/lib/public-fns";
import { matchBump, nextStepId, stepById, stepTypeLabel } from "@/lib/conversion";
import { firstUpsellOffer, resolveBumpOffer, resolveUpsellOffer } from "@/lib/conversion.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const clean = (value, max = 120) => String(value || "").trim().slice(0, max);
const token = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).replace(/-/g, "");

const STEP_TYPES = ["landing", "product", "checkout", "upsell", "thankyou"];

const storeSummary = (store) => ({
  id: store.id,
  name: store.name,
  slug: store.slug,
  logo_url: store.logo_url || "",
  description: store.description || "",
  template: store.template || "",
  theme: store.theme || "",
  primary_color: store.primary_color || "",
  secondary_color: store.secondary_color || "",
  background_color: store.background_color || "",
  font_family: store.font_family || "",
  default_language: store.default_language || "ar",
  default_delivery_fee: round(store.default_delivery_fee),
  free_delivery_threshold: round(store.free_delivery_threshold),
});

const minimalStep = (step, index) => ({
  id: step.id,
  type: STEP_TYPES.includes(step.type) ? step.type : "landing",
  label: step.label || stepTypeLabel(step.type),
  index,
});

// ─── واجهة الزائر ───────────────────────────────────────────────────────────

export const getPublicFunnel = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120), stepId: z.string().max(40).optional().nullable() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const funnel = asArray(
      await db.Funnel.filter({ slug: data.slug, status: "published" }, { limit: 1 }),
    )[0];
    if (!funnel) return null;

    const store = asArray(await db.Store.filter({ id: funnel.store_id }, { limit: 1 }))[0];
    if (!store || store.is_published === false || store.is_suspended) return null;

    const steps = asArray(funnel.steps);
    if (!steps.length) return null;
    const current = stepById(steps, data.stepId) || steps[0];
    const tracked = store.inventory_tracking_enabled !== false;
    const product = current.product_id ? await db.Product.get(current.product_id).catch(() => null) : null;

    let sections = [];
    if (current.theme_page_id) {
      const page = await db.ThemePage.get(current.theme_page_id).catch(() => null);
      if (page?.document) {
        sections = resolveDocument(
          page.document,
          current.type === "product" ? "product" : "landing",
          store.template || "atelier",
        );
      }
    }
    if (!sections.length && current.landing_id) {
      const landing = await db.ProductLanding.get(current.landing_id).catch(() => null);
      if (landing) sections = landingDefaultDocument(landing, landing.design);
    }
    if (!sections.length && current.type === "landing") {
      sections = resolveDocument(null, "landing", store.template || "atelier");
    }

    let bump = null;
    if (current.type === "checkout") {
      const offers = asArray(
        await db.OrderBump.filter({ store_id: store.id, is_active: true }, { sort: "sort_order", limit: 20 }),
      );
      const offer = matchBump(offers, {
        productId: current.product_id || "",
        landingId: current.landing_id || "",
      });
      if (offer) bump = await resolveBumpOffer(db, store, offer);
    }

    let upsell = null;
    if (current.type === "upsell") {
      upsell = await resolveUpsellOffer(db, store, await firstUpsellOffer(db, store.id));
    }

    const products = asArray(
      await db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 24 }),
    );

    return {
      store: publicStore(store),
      funnel: {
        id: funnel.id,
        name: funnel.name,
        slug: funnel.slug,
        steps: steps.map(minimalStep),
      },
      current: {
        ...minimalStep(current, steps.findIndex((step) => step.id === current.id)),
        headline: current.headline || "",
        subtitle: current.subtitle || "",
        cta_text: current.cta_text || "متابعة",
        next: current.next || "",
        on_accept: current.on_accept || "",
        on_reject: current.on_reject || "",
        sections,
        blocks: sanitizeBlocks(current.blocks),
        product: product ? publicProduct(product, tracked) : null,
        bump,
        upsell,
      },
      products: products.map((row) => publicProduct(row, tracked)),
    };
  });

// زيارة خطوة: تُسجّل مرة واحدة لكل جلسة، وتزيد عدّاد المسار.
export const trackFunnelStep = createServerFn({ method: "POST" })
  .validator(
    z.object({
      funnel_id: z.string().min(1).max(64),
      step_id: z.string().min(1).max(40),
      step_index: z.number().int().min(0).max(30).optional(),
      step_type: z.string().max(20).optional(),
      session_token: z.string().min(8).max(64),
      utm_source: z.string().max(60).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const funnel = await db.Funnel.get(data.funnel_id).catch(() => null);
    if (!funnel || funnel.status !== "published") return { ok: false };

    const seen = asArray(
      await db.FunnelSession.filter(
        { session_token: data.session_token, step_id: data.step_id, event: "view" },
        { limit: 1 },
      ),
    )[0];
    if (seen) return { ok: true, already: true };

    await db.FunnelSession.create({
      store_id: funnel.store_id,
      funnel_id: funnel.id,
      session_token: data.session_token,
      step_id: data.step_id,
      step_index: round(data.step_index),
      step_type: data.step_type || "",
      event: "view",
      utm_source: clean(data.utm_source, 60),
    });
    await db.Funnel.update(funnel.id, { views: round(funnel.views) + 1 });
    return { ok: true, already: false };
  });

export const newFunnelSession = createServerFn({ method: "POST" }).handler(() => ({ token: token() }));

// عرض ما بعد الطلب لأي طلب في المتجر، مربوط برابط التتبع وحده.
export const getOrderUpsell = createServerFn({ method: "GET" })
  .validator(z.object({ token: z.string().min(6).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const order = asArray(await db.Order.filter({ tracking_token: data.token }, { limit: 1 }))[0];
    if (!order) return null;

    const store = asArray(await db.Store.filter({ id: order.store_id }, { limit: 1 }))[0];
    if (!store) return null;

    const offer = await resolveUpsellOffer(db, store, await firstUpsellOffer(db, store.id));
    if (!offer) return null;

    return {
      order_number: order.order_number,
      total: round(order.total),
      status: order.status,
      applied: !!order.upsell_applied,
      upsell: offer,
    };
  });

export const applyOrderUpsell = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(6).max(80),
      product_id: z.string().min(1).max(64),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const order = asArray(await db.Order.filter({ tracking_token: data.token }, { limit: 1 }))[0];
    if (!order) throw new Error("الطلب غير موجود");
    if (order.upsell_applied) return { ok: true, already: true, total: round(order.total) };
    if (!["new", "pending"].includes(order.status)) throw new Error("لا يمكن إضافة العرض بعد تأكيد الطلب");

    const store = asArray(await db.Store.filter({ id: order.store_id }, { limit: 1 }))[0];
    if (!store) throw new Error("المتجر غير متاح");

    const offer = await resolveUpsellOffer(db, store, await firstUpsellOffer(db, store.id));
    if (!offer) throw new Error("لا يوجد عرض إضافي على هذا الطلب");

    // يُسمح فقط بمنتج العرض أو بديله الأخف، وبالسعر المحفوظ على الخادم.
    const pick =
      data.product_id === offer.product_id
        ? { product_id: offer.product_id, name: offer.name, image: offer.image, price: offer.price }
        : offer.downsell && data.product_id === offer.downsell.product_id
          ? {
              product_id: offer.downsell.product_id,
              name: offer.downsell.name,
              image: offer.downsell.image,
              price: offer.downsell.price,
            }
          : null;
    if (!pick) throw new Error("هذا العرض غير متاح");

    const product = await db.Product.get(pick.product_id).catch(() => null);
    if (!product) throw new Error("العرض غير متوفر حالياً");

    await db.OrderItem.create({
      store_id: order.store_id,
      order_id: order.id,
      product_id: product.id,
      variant_id: "",
      product_name: `${product.name} — عرض بعد الطلب`,
      variant_label: "",
      image_url: pick.image || "",
      quantity: 1,
      unit_price: pick.price,
      cost_price: round(product.cost_price),
      line_total: pick.price,
      is_upsell: true,
    });

    await db.Order.update(order.id, {
      subtotal: round(order.subtotal) + pick.price,
      total: round(order.total) + pick.price,
      items_count: round(order.items_count) + 1,
      upsell_applied: true,
      upsell_total: pick.price,
    });

    await db.Product.updateMany(
      { id: product.id, store_id: order.store_id },
      { $inc: { sold_count: 1 } },
    ).catch(() => null);

    if (order.funnel_id) {
      const funnel = await db.Funnel.get(order.funnel_id).catch(() => null);
      if (funnel) await db.Funnel.update(funnel.id, { revenue: round(funnel.revenue) + pick.price });
    }

    return { ok: true, total: round(order.total) + pick.price, price: pick.price, name: pick.name };
  });

// ─── لوحة التاجر ────────────────────────────────────────────────────────────

async function requireOwner(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { db: base44.asServiceRole.entities, store: access.store };
}

const StepInput = z.object({
  id: z.string().max(40).optional(),
  type: z.enum(["landing", "product", "checkout", "upsell", "thankyou"]),
  label: z.string().max(60).optional(),
  product_id: z.string().max(64).optional(),
  landing_id: z.string().max(64).optional(),
  theme_page_id: z.string().max(64).optional(),
  blocks: z.array(z.record(z.string(), z.unknown())).max(30).optional(),
  headline: z.string().max(160).optional(),
  subtitle: z.string().max(300).optional(),
  cta_text: z.string().max(40).optional(),
  next: z.string().max(40).optional(),
  on_accept: z.string().max(40).optional(),
  on_reject: z.string().max(40).optional(),
});

const cleanSteps = (steps, products) => {
  const nameOf = (id) => products.find((product) => product.id === id)?.name || "";
  return (steps || []).slice(0, 12).map((step) => ({
    id: step.id || `st_${Math.random().toString(36).slice(2, 9)}`,
    type: step.type,
    label: clean(step.label, 60) || stepTypeLabel(step.type),
    product_id: clean(step.product_id, 64),
    product_name: nameOf(step.product_id),
    landing_id: clean(step.landing_id, 64),
    theme_page_id: clean(step.theme_page_id, 64),
    blocks: sanitizeBlocks(step.blocks || []),
    headline: clean(step.headline, 160),
    subtitle: clean(step.subtitle, 300),
    cta_text: clean(step.cta_text, 40),
    next: clean(step.next, 40),
    on_accept: clean(step.on_accept, 40),
    on_reject: clean(step.on_reject, 40),
  }));
};

const makeSlug = async (db, name, currentId) => {
  const base =
    String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "funnel";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const clash = asArray(await db.Funnel.filter({ slug }, { limit: 1 }))[0];
    if (!clash || clash.id === currentId) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
};

export const listFunnels = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwner(context);
    const rows = asArray(
      await db.Funnel.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
    );
    return rows.map((funnel) => ({
      id: funnel.id,
      name: funnel.name,
      slug: funnel.slug,
      status: funnel.status === "published" ? "published" : "draft",
      steps: asArray(funnel.steps).length,
      views: round(funnel.views),
      orders: round(funnel.orders),
      revenue: round(funnel.revenue),
      created_date: funnel.created_date,
    }));
  });

export const getFunnelStudio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ funnelId: z.string().max(64).optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const [products, landings, pages] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { sort: "-created_date", limit: 100 }),
      db.ProductLanding.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
      db.ThemePage.filter({ store_id: store.id }, { sort: "-updated_date", limit: 50 }),
    ]);

    const productList = asArray(products);
    const funnel = data?.funnelId ? await db.Funnel.get(data.funnelId).catch(() => null) : null;
    if (funnel && funnel.store_id !== store.id) throw new Error("هذا المسار غير مرتبط بمتجرك");

    // أقسام الصفحات المحفوظة، لمعاينة كل خطوة داخل المحرر.
    const pageDocuments = {};
    asArray(pages).forEach((page) => {
      if (page.document) {
        pageDocuments[page.id] = resolveDocument(page.document, page.surface, store.template || "atelier");
      }
    });

    const themePages = asArray(pages).map((page) => ({
      id: page.id,
      surface: page.surface,
      label:
        page.surface === "home"
          ? "الصفحة الرئيسية"
          : page.surface === "product"
            ? `منتج: ${productList.find((item) => item.id === page.target_id)?.name || "—"}`
            : `هبوط: ${asArray(landings).find((item) => item.id === page.target_id)?.headline || "—"}`,
    }));

    return {
      store: storeSummary(store),
      funnel: funnel
        ? {
            id: funnel.id,
            name: funnel.name,
            slug: funnel.slug,
            status: funnel.status === "published" ? "published" : "draft",
            steps: asArray(funnel.steps),
            views: round(funnel.views),
            orders: round(funnel.orders),
            revenue: round(funnel.revenue),
          }
        : null,
      products: productList.map((product) => ({
        id: product.id,
        name: product.name,
        price: round(product.price),
        image: product.images?.[0] || "",
        has_variants: !!product.has_variants,
      })),
      landings: asArray(landings).map((landing) => ({
        id: landing.id,
        label: landing.headline || landing.product_name || landing.slug,
        slug: landing.slug || "",
      })),
      themePages,
      pageDocuments,
      definitions: definitionsFor("landing"),
    };
  });

export const saveFunnel = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(80),
      steps: z.array(StepInput).min(1).max(12),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const products = asArray(await db.Product.filter({ store_id: store.id }, { limit: 200 }));
    const steps = cleanSteps(data.steps, products);

    if (data.id) {
      const existing = await db.Funnel.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("هذا المسار غير موجود");
      await db.Funnel.update(data.id, { name: clean(data.name, 80), steps });
      return { id: data.id };
    }

    const created = await db.Funnel.create({
      store_id: store.id,
      name: clean(data.name, 80),
      slug: await makeSlug(db, data.name),
      status: "draft",
      steps,
      views: 0,
      orders: 0,
      revenue: 0,
    });
    return { id: created.id };
  });

export const setFunnelStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["draft", "published"]) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const funnel = await db.Funnel.get(data.id).catch(() => null);
    if (!funnel || funnel.store_id !== store.id) throw new Error("هذا المسار غير موجود");
    if (data.status === "published" && !asArray(funnel.steps).length) {
      throw new Error("أضف خطوة واحدة على الأقل قبل النشر");
    }
    await db.Funnel.update(funnel.id, {
      status: data.status,
      published_at: data.status === "published" ? new Date().toISOString() : funnel.published_at || "",
    });
    return { ok: true, slug: funnel.slug };
  });

export const deleteFunnel = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const funnel = await db.Funnel.get(data.id).catch(() => null);
    if (!funnel || funnel.store_id !== store.id) throw new Error("هذا المسار غير موجود");
    await db.Funnel.delete(funnel.id);
    return { ok: true };
  });

export const getFunnelAnalytics = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ funnelId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const funnel = await db.Funnel.get(data.funnelId).catch(() => null);
    if (!funnel || funnel.store_id !== store.id) throw new Error("هذا المسار غير موجود");

    const [views, orders] = await Promise.all([
      db.FunnelSession.aggregate({
        query: { funnel_id: funnel.id, event: "view" },
        groupBy: "step_id",
      }),
      db.FunnelSession.aggregate({
        query: { funnel_id: funnel.id, event: "order" },
        groupBy: "step_id",
        sum: ["revenue"],
      }),
    ]);

    const viewRows = asArray(views.rows);
    const orderRows = asArray(orders.rows);
    const steps = asArray(funnel.steps).map((step) => {
      const viewCount = round(viewRows.find((row) => row.step_id === step.id)?.count);
      const orderRow = orderRows.find((row) => row.step_id === step.id);
      const orderCount = round(orderRow?.count);
      const revenue = round(orderRow?.sum_revenue);
      return {
        id: step.id,
        label: step.label || stepTypeLabel(step.type),
        type: step.type,
        views: viewCount,
        orders: orderCount,
        revenue,
        conversion: viewCount ? Math.round((orderCount / viewCount) * 1000) / 10 : 0,
      };
    });

    return {
      steps,
      totals: {
        views: steps.reduce((sum, step) => sum + step.views, 0),
        orders: steps.reduce((sum, step) => sum + step.orders, 0),
        revenue: steps.reduce((sum, step) => sum + step.revenue, 0),
      },
    };
  });

// ─── العروض: Bump و Upsell ──────────────────────────────────────────────────

export const listOffers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireOwner(context);
    const [bumps, upsells, products, landings] = await Promise.all([
      db.OrderBump.filter({ store_id: store.id }, { sort: "sort_order", limit: 50 }),
      db.UpsellOffer.filter({ store_id: store.id }, { sort: "sort_order", limit: 50 }),
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 100 }),
      db.ProductLanding.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }),
    ]);
    return {
      bumps: asArray(bumps),
      upsells: asArray(upsells),
      products: asArray(products).map((product) => ({
        id: product.id,
        name: product.name,
        price: round(product.price),
      })),
      landings: asArray(landings).map((landing) => ({
        id: landing.id,
        label: landing.headline || landing.product_name || landing.slug,
      })),
    };
  });

const BumpInput = z.object({
  id: z.string().max(64).optional().nullable(),
  product_id: z.string().min(1).max(64),
  title: z.string().max(120).optional(),
  description: z.string().max(300).optional(),
  price_override: z.number().min(0).max(10000000).optional(),
  discount_percent: z.number().min(0).max(90).optional(),
  applies_to: z.enum(["all", "product", "landing"]),
  target_id: z.string().max(64).optional(),
  image_url: z.string().max(500).optional(),
  is_active: z.boolean().optional(),
});

export const saveOrderBump = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(BumpInput)
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير متوفر في متجرك");

    const payload = {
      store_id: store.id,
      product_id: product.id,
      title: clean(data.title, 120),
      description: clean(data.description, 300),
      price_override: round(data.price_override),
      discount_percent: round(data.discount_percent),
      applies_to: data.applies_to,
      target_id: data.applies_to === "all" ? "" : clean(data.target_id, 64),
      image_url: clean(data.image_url, 500),
      is_active: data.is_active !== false,
    };

    if (data.id) {
      const existing = await db.OrderBump.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("العرض غير موجود");
      await db.OrderBump.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.OrderBump.create({ ...payload, sort_order: 0 });
    return { id: created.id };
  });

export const deleteOrderBump = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const offer = await db.OrderBump.get(data.id).catch(() => null);
    if (!offer || offer.store_id !== store.id) throw new Error("العرض غير موجود");
    await db.OrderBump.delete(offer.id);
    return { ok: true };
  });

const UpsellInput = z.object({
  id: z.string().max(64).optional().nullable(),
  trigger: z.enum(["order_placed", "order_confirmed"]),
  product_id: z.string().min(1).max(64),
  title: z.string().max(120).optional(),
  description: z.string().max(300).optional(),
  price_override: z.number().min(0).max(10000000).optional(),
  discount_percent: z.number().min(0).max(90).optional(),
  downsell_product_id: z.string().max(64).optional(),
  downsell_title: z.string().max(120).optional(),
  is_active: z.boolean().optional(),
});

export const saveUpsellOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(UpsellInput)
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير متوفر في متجرك");
    if (data.downsell_product_id) {
      const down = await db.Product.get(data.downsell_product_id).catch(() => null);
      if (!down || down.store_id !== store.id) throw new Error("منتج البديل غير متوفر في متجرك");
      if (down.id === product.id) throw new Error("اختر منتجاً مختلفاً للبديل الأخف");
    }

    const payload = {
      store_id: store.id,
      trigger: data.trigger,
      product_id: product.id,
      title: clean(data.title, 120),
      description: clean(data.description, 300),
      price_override: round(data.price_override),
      discount_percent: round(data.discount_percent),
      downsell_product_id: clean(data.downsell_product_id, 64),
      downsell_title: clean(data.downsell_title, 120),
      is_active: data.is_active !== false,
    };

    if (data.id) {
      const existing = await db.UpsellOffer.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("العرض غير موجود");
      await db.UpsellOffer.update(data.id, payload);
      return { id: data.id };
    }
    const created = await db.UpsellOffer.create({ ...payload, sort_order: 0 });
    return { id: created.id };
  });

export const deleteUpsellOffer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireOwner(context);
    const offer = await db.UpsellOffer.get(data.id).catch(() => null);
    if (!offer || offer.store_id !== store.id) throw new Error("العرض غير موجود");
    await db.UpsellOffer.delete(offer.id);
    return { ok: true };
  });

export { nextStepId };