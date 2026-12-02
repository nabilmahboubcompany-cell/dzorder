import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import { normalizeDzPhone } from "@/lib/phone";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const DAY_MS = 24 * 60 * 60 * 1000;

async function loadReviewableOrder(db, token) {
  const order = asArray(await db.Order.filter({ tracking_token: token }, { limit: 1 }))[0];
  if (!order) return null;
  const store = await db.Store.get(order.store_id).catch(() => null);
  if (!store || !store.is_published || store.is_suspended) return null;
  return { order, store };
}

function uniqueItems(items) {
  const seen = new Map();
  items.forEach((item) => {
    if (!item.product_id || seen.has(item.product_id)) return;
    seen.set(item.product_id, {
      product_id: item.product_id,
      product_name: item.product_name || "",
      image_url: item.image_url || "",
    });
  });
  return [...seen.values()];
}

async function requireReviewAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "products.write");
  const db = base44.asServiceRole.entities;
  await assertPlanFeature(db, access.store.id, "reviews");
  return { db, store: access.store };
}

export const submitProductReview = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      product_id: z.string().min(1).max(64),
      customer_name: z.string().min(2).max(60),
      phone: z.string().min(8).max(20),
      rating: z.number().int().min(1).max(5),
      comment: z.string().max(600).optional().nullable(),
      images: z.array(z.string().max(600)).max(3).optional(),
      audio_url: z.string().max(600).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store || !store.is_published || store.is_suspended) throw new Error("المتجر غير متاح حالياً");
    await assertPlanFeature(db, store.id, "reviews");

    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const phone = normalizeDzPhone(data.phone) || data.phone.trim();
    const recent = asArray(
      await db.ProductReview.filter({ store_id: store.id, phone }, { sort: "-created_date", limit: 50 }),
    );
    const now = Date.now();
    const sameProduct = recent.find(
      (review) =>
        review.product_id === data.product_id && now - new Date(review.created_date).getTime() < 7 * DAY_MS,
    );
    if (sameProduct) throw new Error("أرسلت تقييماً لهذا المنتج مؤخراً، شكراً لك");
    const lastDay = recent.filter((review) => now - new Date(review.created_date).getTime() < DAY_MS).length;
    if (lastDay >= 3) throw new Error("تجاوزت عدد التقييمات المسموح بها في اليوم");

    await db.ProductReview.create({
      store_id: store.id,
      product_id: product.id,
      product_name: product.name,
      customer_name: data.customer_name.trim(),
      phone,
      rating: data.rating,
      comment: (data.comment || "").trim(),
      images: (data.images || []).filter(Boolean).slice(0, 3),
      audio_url: data.audio_url || "",
      status: "pending",
      is_approved: false,
      verified: false,
    });

    await db.Notification.create({
      store_id: store.id,
      title: "تقييم جديد بانتظار المراجعة",
      message: `${data.customer_name} قيّم «${product.name}» بـ ${data.rating} من 5`,
      type: "system",
      is_read: false,
      link: "/reviews",
    });

    return { ok: true };
  });

export const listStoreReviews = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireReviewAccess(context);
    const rows = asArray(await db.ProductReview.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }));
    return rows.map((review) => ({
      id: review.id,
      product_id: review.product_id,
      product_name: review.product_name || "",
      customer_name: review.customer_name || "",
      phone: review.phone || "",
      rating: round(review.rating),
      comment: review.comment || "",
      images: review.images || [],
      is_approved: review.is_approved === true,
      status: review.status || (review.is_approved ? "published" : "pending"),
      rejection_reason: review.rejection_reason || "",
      verified: review.verified === true || Boolean(review.order_id),
      created_date: review.created_date,
    }));
  });

export const setReviewApproval = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64), is_approved: z.boolean() }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireReviewAccess(context);
    const review = await db.ProductReview.get(data.id).catch(() => null);
    if (!review || review.store_id !== store.id) throw new Error("التقييم غير موجود");
    await db.ProductReview.update(data.id, {
      is_approved: data.is_approved,
      status: data.is_approved ? "published" : "pending",
      rejection_reason: "",
    });
    return { ok: true };
  });

// إشراف التقييمات: معلّق / منشور / مرفوض مع سبب الرفض.
export const setReviewStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["pending", "published", "rejected"]),
      reason: z.string().max(240).optional().default(""),
    }),
  )
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireReviewAccess(context);
    const review = await db.ProductReview.get(data.id).catch(() => null);
    if (!review || review.store_id !== store.id) throw new Error("التقييم غير موجود");
    if (data.status === "rejected" && !data.reason.trim()) throw new Error("اذكر سبب رفض التقييم");
    await db.ProductReview.update(data.id, {
      status: data.status,
      is_approved: data.status === "published",
      rejection_reason: data.status === "rejected" ? data.reason.trim() : "",
    });
    return { ok: true };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireReviewAccess(context);
    const review = await db.ProductReview.get(data.id).catch(() => null);
    if (!review || review.store_id !== store.id) throw new Error("التقييم غير موجود");
    await db.ProductReview.delete(data.id);
    return { ok: true };
  });

// طلبات التقييم: الطلبات المسلّمة التي لم يُقيَّم أي منتج فيها بعد.
export const listReviewRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireReviewAccess(context);
    const orders = asArray(
      await db.Order.filter(
        { store_id: store.id, status: "delivered" },
        { sort: "-delivered_at", limit: 40 },
      ),
    );
    if (!orders.length) return [];
    const orderIds = orders.map((order) => order.id);
    const [itemRows, reviewRows] = await Promise.all([
      db.OrderItem.filter({ store_id: store.id, order_id: { $in: orderIds } }, { limit: 400 }),
      db.ProductReview.filter({ store_id: store.id, order_id: { $in: orderIds } }, { limit: 400 }),
    ]);
    const reviewed = new Set(asArray(reviewRows).map((review) => review.order_id).filter(Boolean));

    return orders
      .filter((order) => order.tracking_token && !reviewed.has(order.id))
      .map((order) => ({
        id: order.id,
        order_number: order.order_number || "",
        customer_name: order.customer_name || "",
        phone: order.phone || "",
        delivered_at: order.delivered_at || order.last_status_change_at || order.updated_date || "",
        token: order.tracking_token,
        items: uniqueItems(asArray(itemRows).filter((item) => item.order_id === order.id)),
      }))
      .filter((order) => order.items.length);
  });

export const getReviewRequest = createServerFn({ method: "GET" })
  .validator(z.object({ token: z.string().min(6).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const found = await loadReviewableOrder(db, data.token);
    if (!found) return null;
    const { order, store } = found;
    const [itemRows, reviewRows] = await Promise.all([
      db.OrderItem.filter({ order_id: order.id }, { limit: 100 }),
      db.ProductReview.filter({ order_id: order.id }, { limit: 100 }),
    ]);
    const reviewed = new Set(asArray(reviewRows).map((review) => review.product_id));

    return {
      store: {
        name: store.name || "",
        logo_url: store.logo_url || "",
        default_language: store.default_language || "ar",
      },
      order: {
        order_number: order.order_number || "",
        customer_name: order.customer_name || "",
        phone: order.phone || "",
      },
      items: uniqueItems(asArray(itemRows)).map((item) => ({
        ...item,
        reviewed: reviewed.has(item.product_id),
      })),
    };
  });

export const submitOrderReview = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(6).max(64),
      customer_name: z.string().min(2).max(60),
      phone: z.string().min(8).max(20),
      reviews: z
        .array(
          z.object({
            product_id: z.string().min(1).max(64),
            rating: z.number().int().min(1).max(5),
            comment: z.string().max(600).optional().nullable(),
          }),
        )
        .min(1)
        .max(20),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const found = await loadReviewableOrder(db, data.token);
    if (!found) throw new Error("رابط التقييم غير صالح أو لم يعد متاحاً");
    const { order, store } = found;
    await assertPlanFeature(db, store.id, "reviews");

    const itemRows = asArray(await db.OrderItem.filter({ order_id: order.id }, { limit: 100 }));
    const allowed = new Map();
    itemRows.forEach((item) => {
      if (item.product_id) allowed.set(item.product_id, item.product_name || "");
    });
    const existing = asArray(await db.ProductReview.filter({ order_id: order.id }, { limit: 100 }));
    const done = new Set(existing.map((review) => review.product_id));
    const phone = normalizeDzPhone(data.phone) || data.phone.trim();

    let created = 0;
    for (const row of data.reviews) {
      if (!allowed.has(row.product_id) || done.has(row.product_id)) continue;
      await db.ProductReview.create({
        store_id: store.id,
        product_id: row.product_id,
        product_name: allowed.get(row.product_id),
        order_id: order.id,
        customer_name: data.customer_name.trim(),
        phone,
        rating: row.rating,
        comment: (row.comment || "").trim(),
        images: [],
        status: "pending",
        is_approved: false,
        verified: true,
      });
      created += 1;
    }
    if (!created) throw new Error("لقد قيّمت منتجات هذا الطلب بالفعل");

    await db.Notification.create({
      store_id: store.id,
      title: "تقييم جديد بعد التسليم",
      message: `${data.customer_name.trim()} قيّم ${created} منتج من الطلب ${order.order_number || ""}`,
      type: "system",
      is_read: false,
      link: "/reviews",
    });

    return { ok: true, created };
  });