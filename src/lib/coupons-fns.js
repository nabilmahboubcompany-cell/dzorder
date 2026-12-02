import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { checkCoupon, computeCouponDiscount, normalizeCouponCode } from "@/lib/coupon";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function requireCouponAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "products.write");
  return { db: base44.asServiceRole.entities, store: access.store };
}

const cartLineSchema = z.object({
  product_id: z.string().max(64),
  category_id: z.string().max(64).optional().nullable(),
  quantity: z.number().min(1).max(999),
  price: z.number().min(0).max(100000000),
});

// سياق الزبون: عدد طلباته السابقة واستعمالاته لهذا الكود.
async function customerCouponContext(db, storeId, phoneRaw, code) {
  const phone = String(phoneRaw || "").replace(/\D/g, "").slice(-9);
  if (phone.length < 8) return { customer_orders: 0, customer_uses: 0 };
  const history = asArray(await db.Order.filter({ store_id: storeId, phone }, { limit: 200 })).filter(
    (row) => row.status !== "cancelled" && row.status !== "refused",
  );
  return {
    customer_orders: history.length,
    customer_uses: history.filter((row) => row.coupon_code === code).length,
  };
}

export const validateCoupon = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      code: z.string().min(1).max(24),
      subtotal: z.number().min(0).max(100000000),
      phone: z.string().max(20).optional().nullable(),
      items: z.array(cartLineSchema).max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store) throw new Error("المتجر غير متاح حالياً");

    const code = normalizeCouponCode(data.code);
    if (!code) throw new Error("أدخل كود الخصم");

    const coupon = asArray(
      await db.Coupon.filter({ store_id: store.id, code, is_active: true }, { limit: 1 }),
    )[0];
    if (!coupon) throw new Error("كود الخصم غير صحيح");

    const history = await customerCouponContext(db, store.id, data.phone, code);
    const ids = [...new Set((data.items || []).map((item) => item.product_id))].slice(0, 60);
    const productRows = ids.length
      ? asArray(await db.Product.filter({ store_id: store.id, id: { $in: ids } }, { limit: 60 }))
      : [];
    const categoryById = new Map(productRows.map((row) => [row.id, row.category_id || ""]));
    const items = (data.items || []).map((item) => ({
      product_id: item.product_id,
      category_id: categoryById.get(item.product_id) || item.category_id || "",
      line_total: round(item.price * item.quantity),
    }));

    const result = checkCoupon(coupon, data.subtotal, { ...history, items });
    if (!result.ok) throw new Error(result.error);

    return {
      code: coupon.code,
      discount: result.discount,
      type: coupon.type || "percent",
      value: round(coupon.value),
      eligible: result.eligible,
    };
  });

// قوائم المنتجات والتصنيفات المتاحة لتقييد الكوبون بها.
export const couponTargets = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireCouponAccess(context);
    const [categories, products] = await Promise.all([
      db.ProductCategory.filter({ store_id: store.id }, { limit: 200 }).catch(() => []),
      db.Product.filter({ store_id: store.id }, { sort: "name", limit: 300 }).catch(() => []),
    ]);
    return {
      categories: asArray(categories).map((row) => ({ id: row.id, name: row.name || "" })),
      products: asArray(products).map((row) => ({ id: row.id, name: row.name || "" })),
    };
  });

export const listCoupons = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireCouponAccess(context);
    const rows = asArray(await db.Coupon.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }));
    return rows.map((coupon) => ({
      id: coupon.id,
      code: coupon.code,
      description: coupon.description || "",
      type: coupon.type || "percent",
      value: round(coupon.value),
      min_subtotal: round(coupon.min_subtotal),
      max_uses: round(coupon.max_uses),
      max_uses_per_customer: round(coupon.max_uses_per_customer),
      used_count: round(coupon.used_count),
      first_order_only: coupon.first_order_only === true,
      starts_at: coupon.starts_at || "",
      expires_at: coupon.expires_at || "",
      product_ids: Array.isArray(coupon.product_ids) ? coupon.product_ids : [],
      category_ids: Array.isArray(coupon.category_ids) ? coupon.category_ids : [],
      is_active: coupon.is_active !== false,
    }));
  });

const couponInput = z.object({
  code: z.string().min(2).max(24),
  description: z.string().max(160).optional().nullable(),
  type: z.enum(["percent", "fixed"]),
  value: z.number().min(1).max(1000000),
  min_subtotal: z.number().min(0).max(1000000).optional(),
  max_uses: z.number().int().min(0).max(100000).optional(),
  max_uses_per_customer: z.number().int().min(0).max(1000).optional(),
  first_order_only: z.boolean().optional(),
  starts_at: z.string().max(20).optional().nullable(),
  product_ids: z.array(z.string().max(64)).max(100).optional(),
  category_ids: z.array(z.string().max(64)).max(50).optional(),
  expires_at: z.string().max(20).optional().nullable(),
  is_active: z.boolean().optional(),
});

export const saveCoupon = createServerFn({ method: "POST" })
  .validator(couponInput.extend({ id: z.string().max(64).optional().nullable() }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireCouponAccess(context);
    await assertPlanFeature(db, store.id, "coupons");
    const code = normalizeCouponCode(data.code);
    if (!code) throw new Error("أدخل كود صحيح");

    const clash = asArray(
      await db.Coupon.filter({ store_id: store.id, code }, { limit: 5 }),
    ).filter((row) => row.id !== data.id);
    if (clash.length) throw new Error("هذا الكود مستعمل من قبل");

    const payload = {
      store_id: store.id,
      code,
      description: (data.description || "").trim(),
      type: data.type,
      value: data.type === "percent" ? Math.min(100, round(data.value)) : round(data.value),
      min_subtotal: round(data.min_subtotal),
      max_uses: round(data.max_uses),
      max_uses_per_customer: round(data.max_uses_per_customer),
      first_order_only: data.first_order_only === true,
      starts_at: data.starts_at || "",
      product_ids: data.product_ids || [],
      category_ids: data.category_ids || [],
      expires_at: data.expires_at || "",
      is_active: data.is_active !== false,
    };

    if (data.id) {
      await db.Coupon.update(data.id, payload);
      return { ok: true, id: data.id };
    }

    await assertPlanCapacity(db, store.id, {
      featureKey: "coupons", entityName: "Coupon", limitKey: "max_coupons", label: "كوبون",
    });
    const created = await db.Coupon.create({ ...payload, used_count: 0 });
    return { ok: true, id: created.id };
  });

export const deleteCoupon = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .middleware([requireUser])
  .handler(async ({ data, context }) => {
    const { db, store } = await requireCouponAccess(context);
    const coupon = await db.Coupon.get(data.id).catch(() => null);
    if (!coupon || coupon.store_id !== store.id) throw new Error("الكود غير موجود");
    await db.Coupon.delete(data.id);
    return { ok: true };
  });

export const applyCouponToSubtotal = (coupon, subtotal) => computeCouponDiscount(coupon, subtotal);