import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getSubscriptionContext, hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { applyOrderStatus } from "@/lib/order-status.server";
import { autoAssignOrder } from "@/lib/order-assignment.server";
import { attributeCampaignOrder, enqueueAutomationMessages } from "@/lib/marketing.server";
import { PHONE_ERROR_AR, isValidDzPhone } from "@/lib/phone";
import { TRIAL_DAYS } from "@/lib/brand";
import { assertOrderQuota, assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { resolvePlanPayment } from "@/lib/plan-change.server";
import { isLifetimePlan, lifetimeSeatsLimit } from "@/lib/lifetime";
import { TEMPLATE_VALUES } from "@/lib/store-templates";
import { seedDemoContentForStore } from "@/lib/demo-seed.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "").slice(-9);

const generateOrderNumber = () => {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  return `DZ${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
};

const makeSlug = (name) => {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || `store-${Math.random().toString(36).slice(2, 8)}`;
};

export const getMyWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (access.suspended) return { store: null, subscription: null, plan: null, access: null, suspended: true };
    if (!access.store) return { store: null, subscription: null, plan: null, access: null, suspended: false };

    const { subscription, plan } = await getSubscriptionContext(base44, access.store);
    const { meta_capi_token, order_webhook_secret, ...safeStore } = access.store;
    const safeSubscription = subscription
      ? Object.fromEntries(Object.entries(subscription).filter(([key]) => key !== "amount_due" && key !== "notes"))
      : null;
    return {
      store: {
        ...safeStore,
        meta_capi_configured: !!meta_capi_token,
        order_webhook_secret_configured: !!order_webhook_secret,
      },
      subscription: safeSubscription,
      plan,
      suspended: false,
      access: {
        role: access.role,
        is_owner: access.isOwner,
        is_team_member: !access.isOwner,
        member_id: access.member?.id || "",
        permissions: access.permissions,
      },
    };
  });

export const createStore = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      phone: z.string().min(8).max(20),
      wilaya_code: z.string().min(1).max(8),
      wilaya_name: z.string().max(80).optional().nullable(),
      address: z.string().max(200).optional().nullable(),
      description: z.string().max(500).optional().nullable(),
      slug: z.string().max(60).regex(/^[a-z0-9-]+$/).optional().nullable(),
      currency: z.enum(["DZD", "MAD", "SAR", "AED", "USD", "EUR"]).default("DZD"),
      target_market: z.enum(["DZ", "MA", "SA", "AE", "GCC", "OTHER"]).default("DZ"),
      template: z.enum(TEMPLATE_VALUES).default(TEMPLATE_VALUES[0]),
      acquisition_source: z.enum(["facebook", "instagram", "google", "tiktok", "youtube", "friend", "event", "other"]).default("other"),
      acquisition_source_other: z.string().max(120).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;

    const existingAccess = await resolveStoreAccess(base44, context.user);
    if (existingAccess.suspended) throw Object.assign(new Error("هذا الحساب موقوف عن المتجر"), { status: 403 });
    if (existingAccess.store) {
      if (existingAccess.isOwner) {
        const safeStore = Object.fromEntries(Object.entries(existingAccess.store).filter(([key]) => key !== "meta_capi_token" && key !== "order_webhook_secret"));
        return { store: safeStore };
      }
      throw Object.assign(new Error("هذا الحساب عضو في فريق متجر آخر ولا يمكنه إنشاء متجر مستقل"), { status: 403 });
    }

    let slug = makeSlug(data.slug || data.name);
    const taken = asArray(await db.Store.filter({ slug }));
    if (taken.length) slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;

    const store = await base44.entities.Store.create({
      name: data.name,
      slug,
      description: data.description || "",
      phone: data.phone,
      address: data.address || "",
      wilaya_code: data.wilaya_code,
      wilaya_name: data.wilaya_name || "",
      owner_name: context.user.full_name || "",
      currency: data.currency,
      target_market: data.target_market,
      template: data.template,
      acquisition_source: data.acquisition_source,
      acquisition_source_other: data.acquisition_source_other || "",
      payment_methods: ["cod"],
      low_stock_threshold: 5,
      default_delivery_fee: 500,
      is_published: true,
      is_suspended: false,
      plan_name: "تجربة مجانية",
    });

    await db.User.update(context.user.id, { store_id: store.id, phone: data.phone });

    const plans = asArray(await db.SubscriptionPlan.filter({ slug: "trial" }));
    const trialPlan = plans[0];
    // The free trial is capped at 7 days no matter what a plan record says.
    const trialDays = Math.min(trialPlan?.trial_days || TRIAL_DAYS, TRIAL_DAYS);
    const trialEnds = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString();

    await db.SellerSubscription.create({
      store_id: store.id,
      plan_id: trialPlan?.id || "",
      plan_name: trialPlan?.name || "تجربة مجانية",
      status: "trial",
      billing_cycle: "trial",
      period_months: 0,
      trial_ends_at: trialEnds,
      current_period_end: trialEnds,
      orders_used: 0,
      orders_period_start: new Date().toISOString(),
      amount_due: 0,
    });

    await db.DeliveryCompany.bulkCreate([
      { store_id: store.id, name: "Yalidine", phone: "", base_price: 500, return_price: 250, is_active: true },
      { store_id: store.id, name: "ZR Express", phone: "", base_price: 450, return_price: 250, is_active: true },
    ]);

    // محتوى تجريبي جاهز فور إنشاء المتجر: منتجات + صفحة هبوط + صفحة شكر.
    // لا يُفشل إنشاء المتجر إذا تعذّر، ويمكن حذفه من لوحة القوالب.
    await seedDemoContentForStore(db, store).catch(() => null);

    await db.Notification.create({
      store_id: store.id,
      title: "مرحباً بك في DzOrder",
      message: "متجرك جاهز. أضف أول منتج وشارك رابط متجرك مع زبائنك.",
      type: "system",
      link: "/products/new",
    });

    return { store };
  });

export const saveStoreSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    name: z.string().min(2).max(80),
    slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/),
    description: z.string().max(500).optional().default(""),
    logo_url: z.string().max(1000).optional().default(""),
    banner_url: z.string().max(1000).optional().default(""),
    phone: z.string().min(8).max(20),
    secondary_phone: z.string().max(20).optional().default(""),
    address: z.string().max(200).optional().default(""),
    wilaya_code: z.string().max(8).optional().default(""),
    whatsapp: z.string().max(30).optional().default(""),
    facebook: z.string().max(300).optional().default(""),
    instagram: z.string().max(300).optional().default(""),
    low_stock_threshold: z.number().int().min(0).max(100000),
    default_delivery_fee: z.number().min(0).max(100000),
    free_delivery_threshold: z.number().min(0).max(100000000).optional().default(0),
    gift_product_id: z.string().max(64).optional().default(""),
    gift_threshold: z.number().min(0).max(100000000).optional().default(0),
    default_language: z.enum(["ar", "fr"]).default("ar"),
    meta_pixel_id: z.string().max(100).optional().default(""),
    tiktok_pixel_id: z.string().max(100).optional().default(""),
    meta_capi_token: z.string().max(1000).optional().default(""),
    meta_conversion_event: z.enum(["purchase", "lead"]).default("purchase"),
    shipping_policy: z.string().max(4000).optional().default(""),
    returns_policy: z.string().max(4000).optional().default(""),
    order_webhook_url: z.string().max(1000).optional().default(""),
    order_webhook_secret: z.string().max(500).optional().default(""),
    is_published: z.boolean().default(true),
    checkout_mode: z.enum(["cart", "direct"]).default("cart"),
    quick_checkout_enabled: z.boolean().default(true),
    quantity_selector_enabled: z.boolean().default(true),
  }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store || !access.isOwner) {
      throw Object.assign(new Error("إعدادات المتجر متاحة للمالك فقط"), { status: 403 });
    }
    const db = base44.asServiceRole.entities;
    const webhookChanged =
      data.order_webhook_url !== (access.store.order_webhook_url || "") ||
      (!!data.order_webhook_secret && data.order_webhook_secret !== (access.store.order_webhook_secret || ""));
    if (webhookChanged && (data.order_webhook_url || data.order_webhook_secret)) {
      await assertPlanFeature(db, access.store.id, "webhooks");
    }
    const slugMatches = asArray(await db.Store.filter({ slug: data.slug }, { limit: 10 }));
    if (slugMatches.some((item) => item.id !== access.store.id)) {
      throw Object.assign(new Error("هذا الرابط مستخدم من متجر آخر"), { status: 409 });
    }
    if (data.gift_product_id) {
      const gift = await db.Product.get(data.gift_product_id).catch(() => null);
      if (!gift || gift.store_id !== access.store.id) {
        throw Object.assign(new Error("منتج الهدية يجب أن يكون من متجرك"), { status: 400 });
      }
    }
    const wilaya = data.wilaya_code
      ? asArray(await db.Wilaya.filter({ code: data.wilaya_code }, { limit: 1 }))[0]
      : null;
    const storePatch = { ...data };
    if (!data.meta_capi_token) delete storePatch.meta_capi_token;
    if (!data.order_webhook_secret) delete storePatch.order_webhook_secret;
    const saved = await db.Store.update(access.store.id, {
      ...storePatch,
      wilaya_name: wilaya?.name_ar || "",
      gift_product_name: data.gift_product_id
        ? (await db.Product.get(data.gift_product_id).catch(() => null))?.name || ""
        : "",
      payment_methods: ["cod"],
    });
    return { saved: !!saved?.id };
  });

export const getManualOrderOptions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return { products: [], companies: [], wilayas: [] };
    requirePermission(access, "orders.write");
    requirePermission(access, "products.read");
    const db = base44.asServiceRole.entities;
    const [productRows, variantRows, companyRows, wilayaRows] = await Promise.all([
      db.Product.filter({ store_id: store.id, is_active: true }, { limit: 300 }),
      db.ProductVariant.filter({ store_id: store.id }, { limit: 600 }),
      hasPermission(access, "delivery.read")
        ? db.DeliveryCompany.filter({ store_id: store.id }, { limit: 50 })
        : Promise.resolve([]),
      db.Wilaya.list({ sort: "code", limit: 100 }),
    ]);
    const variants = asArray(variantRows);
    return {
      products: asArray(productRows).map((product) => ({
        id: product.id,
        name: product.name,
        price: round(product.price),
        stock_quantity: round(product.stock_quantity),
        has_variants: !!product.has_variants,
        variants: variants.filter((variant) => variant.product_id === product.id).map((variant) => ({
          id: variant.id,
          size: variant.size || "",
          color: variant.color || "",
          stock_quantity: round(variant.stock_quantity),
          price_override: variant.price_override ?? null,
        })),
      })),
      companies: asArray(companyRows).map((company) => ({ id: company.id, name: company.name || "" })),
      wilayas: asArray(wilayaRows).map((wilaya) => ({ code: wilaya.code, name_ar: wilaya.name_ar || "" })),
    };
  });

export const getSellerProductCatalog = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { products: [], categories: [] };
    requirePermission(access, "products.read");
    const db = base44.asServiceRole.entities;
    const [productRows, categoryRows, productCount] = await Promise.all([
      db.Product.filter({ store_id: access.store.id }, { sort: "-created_date", limit: 300 }),
      db.ProductCategory.filter({ store_id: access.store.id }, { sort: "sort_order", limit: 100 }),
      db.Product.count({ store_id: access.store.id }),
    ]);
    return {
      products: asArray(productRows).map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug || "",
        sku: product.sku || "",
        category_id: product.category_id || "",
        category_name: product.category_name || "",
        price: round(product.price),
        track_inventory: product.track_inventory !== false,
        stock_quantity: round(product.stock_quantity),
        images: asArray(product.images),
        is_active: product.is_active !== false,
        has_variants: !!product.has_variants,
        publish_status: product.publish_status || (product.is_active !== false ? "published" : "draft"),
        is_featured: product.is_featured === true,
        low_stock_threshold: round(product.low_stock_threshold),
      })),
      categories: asArray(categoryRows).map((category) => ({
        id: category.id,
        name: category.name,
        sort_order: category.sort_order || 0,
      })),
      product_count: round(productCount),
    };
  });

export const getSellerProductFormData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ product_id: z.string().max(64).optional().nullable() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return null;
    requirePermission(access, "products.write");
    const db = base44.asServiceRole.entities;
    const productId = data?.product_id || "";
    const [categoryRows, product] = await Promise.all([
      db.ProductCategory.filter({ store_id: access.store.id }, { sort: "sort_order", limit: 100 }),
      productId ? db.Product.get(productId).catch(() => null) : Promise.resolve(null),
    ]);
    if (productId && (!product || product.store_id !== access.store.id)) {
      throw Object.assign(new Error("المنتج غير موجود في متجرك"), { status: 404 });
    }
    const variants = product
      ? asArray(await db.ProductVariant.filter({ store_id: access.store.id, product_id: product.id }, { limit: 100 }))
      : [];
    const canReadFinance = access.permissions.includes("*") || access.permissions.includes("finance.read");
    const canWriteFinance = canReadFinance && (access.permissions.includes("*") || access.permissions.includes("finance.write"));
    const safeProduct = product
      ? {
          id: product.id,
          name: product.name,
          slug: product.slug || "",
          short_description: product.short_description || "",
          description: product.description || "",
          images: asArray(product.images),
          price: round(product.price),
          compare_at_price: round(product.compare_at_price),
          quantity_prices: asArray(product.quantity_prices),
          ...(canReadFinance ? { cost_price: round(product.cost_price) } : {}),
          sku: product.sku || "",
          category_id: product.category_id || "",
          track_inventory: product.track_inventory !== false,
          stock_quantity: round(product.stock_quantity),
          is_active: product.is_active !== false,
          has_variants: !!product.has_variants,
        }
      : null;
    return {
      product: safeProduct,
      variants: variants.map((variant) => ({
        id: variant.id,
        size: variant.size || "",
        color: variant.color || "",
        stock_quantity: round(variant.stock_quantity),
        price_override: variant.price_override ?? null,
      })),
      categories: asArray(categoryRows).map((category) => ({
        id: category.id,
        name: category.name,
        sort_order: category.sort_order || 0,
      })),
      can_read_finance: canReadFinance,
      can_write_finance: canWriteFinance,
    };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      status: z.enum([
        "new",
        "pending",
        "confirmed",
        "preparing",
        "shipped",
        "in_transit",
        "delivered",
        "cancelled",
        "refused",
        "returned",
      ]),
      note: z.string().max(400).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await base44.asServiceRole.entities.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== access.store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    return applyOrderStatus({
      base44,
      user: context.user,
      order_id: data.order_id,
      status: data.status,
      note: data.note || "",
    });
  });

const manualItemSchema = z.object({
  product_id: z.string().min(1).max(64),
  variant_id: z.string().max(64).optional().nullable(),
  quantity: z.number().int().min(1).max(50),
});

export const createManualOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      customer: z.object({
        full_name: z.string().min(2).max(80),
        phone: z.string().min(8).max(20),
        secondary_phone: z.string().max(20).optional().nullable(),
        wilaya_code: z.string().min(1).max(8),
        municipality: z.string().max(80).optional().nullable(),
        address: z.string().max(300).optional().nullable(),
      }),
      items: z.array(manualItemSchema).min(1).max(20),
      delivery_fee: z.number().min(0).max(100000).optional(),
      payment_method: z.string().max(30).optional(),
      delivery_company_id: z.string().max(64).optional().nullable(),
      notes: z.string().max(400).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");
    const store = access.store;

    // Enforce the same subscription and order quota rules as public storefront orders.
    const { subscription: quotaSubscription, over_quota: quotaOver } = await assertOrderQuota(db, store.id);

    const lineItems = [];
    let subtotal = 0;
    let costTotal = 0;

    for (const item of data.items) {
      const product = await db.Product.get(item.product_id).catch(() => null);
      if (!product || product.store_id !== store.id) throw new Error("منتج غير صالح");

      let variant = null;
      if (item.variant_id) {
        variant = await db.ProductVariant.get(item.variant_id).catch(() => null);
        if (!variant || variant.product_id !== product.id) throw new Error("خيار غير صالح");
      }

      const unitPrice = round(variant?.price_override || product.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      costTotal += round(product.cost_price) * item.quantity;

      lineItems.push({
        store_id: store.id,
        product_id: product.id,
        variant_id: variant?.id || "",
        product_name: product.name,
        variant_label: [variant?.size, variant?.color].filter(Boolean).join(" / "),
        image_url: product.images?.[0] || "",
        quantity: item.quantity,
        unit_price: unitPrice,
        cost_price: round(product.cost_price),
        line_total: lineTotal,
      });
    }

    const deliveryFee = data.delivery_fee ?? round(store.default_delivery_fee ?? 500);
    const total = subtotal + deliveryFee;
    if (!isValidDzPhone(data.customer.phone)) throw new Error(PHONE_ERROR_AR);
    const phone = digits(data.customer.phone);

    let deliveryCompany = null;
    if (data.delivery_company_id) {
      deliveryCompany = await db.DeliveryCompany.get(data.delivery_company_id).catch(() => null);
      if (deliveryCompany && deliveryCompany.store_id !== store.id) deliveryCompany = null;
    }

    const existing = asArray(await db.Customer.filter({ store_id: store.id, phone }));
    let customerId = existing[0]?.id;
    if (existing[0]) {
      await db.Customer.update(existing[0].id, {
        full_name: data.customer.full_name,
        secondary_phone: data.customer.secondary_phone || "",
        wilaya_code: data.customer.wilaya_code,
        municipality: data.customer.municipality || "",
        address: data.customer.address || "",
        orders_count: (existing[0].orders_count || 0) + 1,
        total_spent: round(existing[0].total_spent) + total,
        last_order_date: new Date().toISOString(),
      });
    } else {
      const created = await db.Customer.create({
        store_id: store.id,
        full_name: data.customer.full_name,
        phone,
        secondary_phone: data.customer.secondary_phone || "",
        wilaya_code: data.customer.wilaya_code,
        municipality: data.customer.municipality || "",
        address: data.customer.address || "",
        orders_count: 1,
        total_spent: total,
        last_order_date: new Date().toISOString(),
      });
      customerId = created.id;
    }

    const wilaya = asArray(await db.Wilaya.filter({ code: data.customer.wilaya_code }))[0];
    const orderNumber = generateOrderNumber();

    const order = await db.Order.create({
      store_id: store.id,
      order_number: orderNumber,
      tracking_token: (globalThis.crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).replace(/-/g, ""),
      customer_id: customerId,
      customer_name: data.customer.full_name,
      phone,
      secondary_phone: data.customer.secondary_phone || "",
      wilaya_code: data.customer.wilaya_code,
      wilaya_name: wilaya?.name_ar || "",
      municipality: data.customer.municipality || "",
      address: data.customer.address || "",
      items_count: lineItems.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      cost_total: costTotal,
      delivery_fee: deliveryFee,
      total,
      payment_method: data.payment_method || "cod",
      status: "new",
      source: "manual",
      quota_over: quotaOver === true,
      stock_deducted: false,
      sold_count_counted: true,
      notes: data.notes || "",
      delivery_company_id: deliveryCompany?.id || "",
      delivery_company_name: deliveryCompany?.name || "",
    });

    await db.OrderItem.bulkCreate(lineItems.map((item) => ({ ...item, order_id: order.id })));

    // عدّاد المبيعات الحقيقي لكل منتج — يغذّي قسم «الأكثر مبيعاً» في المتجر.
    await Promise.all(
      lineItems.map((item) =>
        db.Product.updateMany(
          { id: item.product_id, store_id: store.id },
          { $inc: { sold_count: Number(item.quantity) || 0 } },
        ).catch(() => null),
      ),
    );
    await db.OrderStatusHistory.create({
      store_id: store.id,
      order_id: order.id,
      from_status: "",
      to_status: "new",
      note: "طلب مسجل يدوياً",
      changed_by: context.user.full_name || "",
    });

    await enqueueAutomationMessages(db, { store_id: store.id, trigger: "order_created", order });
    await attributeCampaignOrder(db, { store_id: store.id, phone, order });

    await autoAssignOrder(db, store.id, order);

    if (deliveryCompany) {
      await db.Shipment.create({
        store_id: store.id,
        order_id: order.id,
        order_number: orderNumber,
        customer_name: data.customer.full_name,
        phone,
        wilaya_code: data.customer.wilaya_code,
        wilaya_name: wilaya?.name_ar || "",
        municipality: data.customer.municipality || "",
        address: data.customer.address || "",
        delivery_company_id: deliveryCompany.id,
        delivery_company_name: deliveryCompany.name,
        delivery_type: "home",
        delivery_fee: deliveryFee,
        cod_amount: (data.payment_method || "cod") === "cod" ? total : 0,
        status: "pending",
      });
    }

    if (quotaSubscription) {
      await db.SellerSubscription.update(quotaSubscription.id, {
        orders_used: (quotaSubscription.orders_used || 0) + 1,
        orders_period_start: quotaSubscription.orders_period_start,
      });
    }

    base44.analytics.track({ eventName: "order_created" });

    return { id: order.id, order_number: orderNumber, total };
  });


const productVariantInput = z.object({
  id: z.string().max(64).optional().nullable(),
  size: z.string().max(40).optional().nullable(),
  color: z.string().max(40).optional().nullable(),
  stock_quantity: z.number().int().min(0).max(1000000),
  price_override: z.number().min(0).max(50000000).optional().nullable(),
});

export const saveSellerProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional().nullable(),
      name: z.string().min(2).max(120),
      slug: z.string().min(1).max(100),
      short_description: z.string().max(300).optional(),
      description: z.string().max(10000).optional(),
      images: z.array(z.string().max(1000)).max(5).optional(),
      price: z.number().min(0).max(50000000),
      compare_at_price: z.number().min(0).max(50000000).optional(),
      quantity_prices: z.array(z.object({
        min_quantity: z.number().int().min(2).max(100000),
        price: z.number().min(0).max(50000000),
        label: z.string().max(40).optional().default(""),
        badge: z.string().max(24).optional().default(""),
      })).max(20).optional(),
      cost_price: z.number().min(0).max(50000000).optional(),
      sku: z.string().max(60).optional(),
      category_id: z.string().max(64).optional(),
      track_inventory: z.boolean().optional(),
      stock_quantity: z.number().int().min(0).max(1000000),
      is_active: z.boolean(),
      has_variants: z.boolean(),
      sizes: z.array(z.string().max(40)).max(100).optional(),
      colors: z.array(z.string().max(40)).max(100).optional(),
      variants: z.array(productVariantInput).max(100).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    requirePermission(access, "products.write");
    const db = base44.asServiceRole.entities;
    const store = access.store;
    await assertPlanFeature(db, store.id, "products");

    const existingProduct = data.id ? await db.Product.get(data.id).catch(() => null) : null;
    if (data.id && (!existingProduct || existingProduct.store_id !== store.id)) {
      throw Object.assign(new Error("المنتج غير موجود في متجرك"), { status: 404 });
    }
    if (data.cost_price !== undefined) {
      requirePermission(access, "finance.read");
      requirePermission(access, "finance.write");
    }
    if (!existingProduct) {
      await assertPlanCapacity(db, store.id, {
        featureKey: "products", entityName: "Product", limitKey: "max_products", label: "منتج",
      });
    }

    let categoryName = "";
    if (data.category_id) {
      const category = await db.ProductCategory.get(data.category_id).catch(() => null);
      if (!category || category.store_id !== store.id) throw new Error("الفئة المحددة غير مرتبطة بمتجرك");
      categoryName = category.name || "";
    }

    const variants = data.has_variants ? (data.variants || []) : [];
    const currentVariants = existingProduct
      ? asArray(await db.ProductVariant.filter({ store_id: store.id, product_id: existingProduct.id }, { limit: 200 }))
      : [];
    const currentById = new Map(currentVariants.map((item) => [item.id, item]));
    for (const item of variants) {
      if (item.id && !currentById.has(item.id)) throw new Error("أحد خيارات المنتج غير صالح");
    }
    const totalStock = data.has_variants
      ? variants.reduce((sum, item) => sum + item.stock_quantity, 0)
      : data.stock_quantity;
    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      slug: data.slug.trim(),
      short_description: (data.short_description || "").trim(),
      description: (data.description || "").trim(),
      images: (data.images || []).filter(Boolean).slice(0, 5),
      price: round(data.price),
      compare_at_price: round(data.compare_at_price),
      quantity_prices: (data.quantity_prices || []).map((tier) => ({
        min_quantity: tier.min_quantity,
        price: round(tier.price),
        label: String(tier.label || "").trim().slice(0, 40),
        badge: String(tier.badge || "").trim().slice(0, 24),
      })),
      cost_price: data.cost_price !== undefined ? round(data.cost_price) : round(existingProduct?.cost_price),
      sku: (data.sku || "").trim(),
      category_id: data.category_id || "",
      category_name: categoryName,
      track_inventory: data.track_inventory !== false,
      stock_quantity: totalStock,
      is_active: data.is_active,
      has_variants: data.has_variants,
      sizes: [...new Set(variants.map((item) => (item.size || "").trim()).filter(Boolean))],
      colors: [...new Set(variants.map((item) => (item.color || "").trim()).filter(Boolean))],
    };

    const saved = existingProduct
      ? await db.Product.update(existingProduct.id, payload)
      : await db.Product.create(payload);

    const keptIds = new Set();

    for (const item of variants) {
      const variantPayload = {
        store_id: store.id,
        product_id: saved.id,
        size: (item.size || "").trim(),
        color: (item.color || "").trim(),
        stock_quantity: item.stock_quantity,
        price_override: item.price_override === undefined || item.price_override === null
          ? null
          : round(item.price_override),
      };
      if (item.id) {
        keptIds.add(item.id);
        await db.ProductVariant.update(item.id, variantPayload);
      } else {
        await db.ProductVariant.create(variantPayload);
      }
    }

    for (const item of currentVariants) {
      if (!keptIds.has(item.id)) await db.ProductVariant.delete(item.id);
    }

    return { id: saved.id };
  });



export const manageSellerProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.discriminatedUnion("action", [
      z.object({ action: z.literal("set_active"), product_id: z.string().min(1).max(64), is_active: z.boolean() }),
      z.object({ action: z.literal("delete"), product_id: z.string().min(1).max(64) }),
    ]),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    requirePermission(access, "products.write");
    const db = base44.asServiceRole.entities;
    const store = access.store;
    await assertPlanFeature(db, store.id, "products");

    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw Object.assign(new Error("المنتج غير موجود"), { status: 404 });

    if (data.action === "set_active") {
      await db.Product.update(product.id, {
        is_active: data.is_active,
        publish_status: data.is_active ? "published" : "draft",
      });
      return { ok: true };
    }

    const [variants, landings] = await Promise.all([
      db.ProductVariant.filter({ store_id: store.id, product_id: product.id }, { limit: 200 }),
      db.ProductLanding.filter({ store_id: store.id, product_id: product.id }, { limit: 20 }),
    ]);
    for (const variant of asArray(variants)) await db.ProductVariant.delete(variant.id);
    for (const landing of asArray(landings)) {
      const pages = await db.ThemePage.filter({ store_id: store.id, surface: "landing", target_id: landing.id }, { limit: 10 });
      for (const page of asArray(pages)) await db.ThemePage.delete(page.id);
      await db.ProductLanding.delete(landing.id);
    }
    const productPages = await db.ThemePage.filter({ store_id: store.id, surface: "product", target_id: product.id }, { limit: 10 });
    for (const page of asArray(productPages)) await db.ThemePage.delete(page.id);
    await db.Product.delete(product.id);
    return { ok: true };
  });

export const manageProductCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.discriminatedUnion("action", [
      z.object({ action: z.literal("create"), name: z.string().min(2).max(80), sort_order: z.number().int().min(0).max(1000) }),
      z.object({ action: z.literal("rename"), category_id: z.string().min(1).max(64), name: z.string().min(2).max(80) }),
      z.object({ action: z.literal("reorder"), category_id: z.string().min(1).max(64), target_id: z.string().min(1).max(64) }),
      z.object({ action: z.literal("delete"), category_id: z.string().min(1).max(64) }),
    ]),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    requirePermission(access, "products.write");
    const db = base44.asServiceRole.entities;
    const store = access.store;
    await assertPlanFeature(db, store.id, "products");

    if (data.action === "create") {
      const created = await db.ProductCategory.create({
        store_id: store.id,
        name: data.name.trim(),
        slug: data.name.trim().toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80),
        sort_order: data.sort_order,
      });
      return { id: created.id };
    }

    const category = await db.ProductCategory.get(data.category_id).catch(() => null);
    if (!category || category.store_id !== store.id) throw Object.assign(new Error("الفئة غير موجودة"), { status: 404 });

    if (data.action === "rename") {
      const name = data.name.trim();
      const slug = name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
      await db.ProductCategory.update(category.id, { name, slug });
      await db.Product.updateMany(
        { store_id: store.id, category_id: category.id },
        { $set: { category_name: name } },
      );
      return { ok: true };
    }

    if (data.action === "reorder") {
      const target = await db.ProductCategory.get(data.target_id).catch(() => null);
      if (!target || target.store_id !== store.id) throw new Error("الفئة المستهدفة غير موجودة");
      await db.ProductCategory.bulkUpdate([
        { id: category.id, sort_order: target.sort_order ?? 0 },
        { id: target.id, sort_order: category.sort_order ?? 0 },
      ]);
      return { ok: true };
    }

    await db.Product.updateMany(
      { store_id: store.id, category_id: category.id },
      { $set: { category_id: "", category_name: "" } },
    );
    await db.ProductCategory.delete(category.id);
    return { ok: true };
  });

export const adjustStock = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      variant_id: z.string().max(64).optional().nullable(),
      delta: z.number().int().min(-100000).max(100000),
      reason: z.string().max(200).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");
    const db = base44.entities;
    const product = await db.Product.get(data.product_id);
    if (!product || product.store_id !== access.store.id) throw new Error("المنتج غير موجود في متجرك");

    let after = 0;
    if (data.variant_id) {
      const variant = await db.ProductVariant.get(data.variant_id);
      after = Math.max(0, round(variant.stock_quantity) + data.delta);
      await db.ProductVariant.update(variant.id, { stock_quantity: after });
      const variants = asArray(await db.ProductVariant.filter({ product_id: product.id }));
      const totalStock = variants.reduce((sum, v) => sum + round(v.stock_quantity), 0);
      await db.Product.update(product.id, { stock_quantity: totalStock });
    } else {
      after = Math.max(0, round(product.stock_quantity) + data.delta);
      await db.Product.update(product.id, { stock_quantity: after });
    }

    await db.InventoryMovement.create({
      store_id: product.store_id,
      product_id: product.id,
      variant_id: data.variant_id || "",
      product_name: product.name,
      type: data.delta >= 0 ? "in" : "out",
      quantity: Math.abs(data.delta),
      reason: data.reason || "تعديل يدوي للمخزون",
      stock_after: after,
      created_by_name: context.user.full_name || "",
    });

    return { stock_after: after };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "orders.read");
    requirePermission(access, "finance.read");
    requirePermission(access, "products.read");

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [statusRows, expenseRows, products, recentOrders, activity, ordersToday, totalOrders] = await Promise.all([
      db.Order.aggregate({ query: { store_id: store.id }, groupBy: "status", sum: ["total", "cost_total"] }),
      db.Expense.aggregate({ query: { store_id: store.id }, groupBy: "category", sum: ["amount"] }),
      db.Product.filter({ store_id: store.id, is_active: true }, { limit: 200 }),
      db.Order.filter({ store_id: store.id }, { sort: "-created_date", limit: 6 }),
      db.OrderStatusHistory.filter({ store_id: store.id }, { sort: "-created_date", limit: 8 }),
      db.Order.count({ store_id: store.id, created_date: { $gte: startOfDay.toISOString() } }),
      db.Order.count({ store_id: store.id }),
    ]);

    const byStatus = {};
    (statusRows?.rows ?? []).forEach((row) => {
      byStatus[row.status] = {
        count: row.count || 0,
        total: round(row.sum_total),
        cost: round(row.sum_cost_total),
      };
    });
    const countOf = (key) => byStatus[key]?.count || 0;
    const sumOf = (keys) => keys.reduce((sum, key) => sum + (byStatus[key]?.total || 0), 0);
    const costOf = (keys) => keys.reduce((sum, key) => sum + (byStatus[key]?.cost || 0), 0);

    const expensesTotal = (expenseRows?.rows ?? []).reduce((sum, row) => sum + round(row.sum_amount), 0);
    const deliveredRevenue = sumOf(["delivered"]);
    const deliveredCost = costOf(["delivered"]);
    const expectedRevenue = sumOf(["confirmed", "preparing", "shipped", "in_transit"]);

    const threshold = store.low_stock_threshold ?? 5;
    const productList = asArray(products);
    const lowStock = productList
      .filter((p) => p.track_inventory !== false && round(p.stock_quantity) <= threshold)
      .sort((a, b) => round(a.stock_quantity) - round(b.stock_quantity))
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, stock_quantity: round(p.stock_quantity), price: round(p.price) }));

    return {
      store: { id: store.id, name: store.name, slug: store.slug, plan_name: store.plan_name || "" },
      ordersToday,
      totalOrders,
      pending: countOf("new") + countOf("pending"),
      confirmed: countOf("confirmed") + countOf("preparing"),
      inDelivery: countOf("shipped") + countOf("in_transit"),
      delivered: countOf("delivered"),
      cancelled: countOf("cancelled") + countOf("refused") + countOf("returned"),
      expectedRevenue,
      realizedRevenue: deliveredRevenue,
      expensesTotal,
      netProfit: deliveredRevenue - deliveredCost - expensesTotal,
      lowStock,
      recentOrders: asArray(recentOrders).map((o) => ({
        id: o.id,
        order_number: o.order_number,
        customer_name: o.customer_name,
        total: round(o.total),
        status: o.status,
        created_date: o.created_date,
      })),
      activity: asArray(activity).map((a) => ({
        id: a.id,
        order_id: a.order_id,
        from_status: a.from_status,
        to_status: a.to_status,
        note: a.note,
        created_date: a.created_date,
      })),
    };
  });

export const submitPaymentProof = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      plan_id: z.string().min(1).max(64),
      billing_cycle: z.enum(["monthly", "yearly"]).default("monthly"),
      months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]).optional(),
      method: z.enum(["manual", "cib", "edahabia"]),
      reference: z.string().max(120).optional().nullable(),
      payer_name: z.string().max(120).optional().nullable(),
      proof_url: z.string().max(600).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "store.manage");
    if (!access.isOwner) throw Object.assign(new Error("تغيير الاشتراك متاح لمالك المتجر فقط"), { status: 403 });

    const plan = await db.SubscriptionPlan.get(data.plan_id);
    if (!plan || plan.is_active === false) throw new Error("الخطة غير متاحة حالياً");

    const subs = asArray(await db.SellerSubscription.filter({ store_id: store.id }));
    const subscription = subs[0] ?? null;
    const currentPlan = subscription?.plan_id
      ? await db.SubscriptionPlan.get(subscription.plan_id).catch(() => null)
      : null;

    // مدى الحياة: دفعة واحدة بالسعر الكامل، بلا ترقية تناسبية.
    const lifetime = isLifetimePlan(plan);
    if (lifetime) {
      const taken = Number(await db.SellerSubscription.count({ plan_id: plan.id, status: "active" }).catch(() => 0)) || 0;
      if (taken >= lifetimeSeatsLimit(plan)) throw new Error("انتهت مقاعد عرض مدى الحياة. تواصل معنا للانتظار.");
    }
    const change = lifetime
      ? { kind: "new", amount: round(plan.price_monthly), period_months: 1, billing_cycle: "monthly", proration_credit: 0 }
      : resolvePlanPayment({
          plan,
          months: data.months ?? data.billing_cycle ?? 1,
          currentPlan,
          subscription,
        });
    if (change.kind === "downgrade") {
      throw new Error("تخفيض الخطة لا يحتاج دفعاً: يُطبَّق تلقائياً في تاريخ التجديد");
    }
    const amount = change.amount;

    const payment = await db.PaymentRecord.create({
      store_id: store.id,
      store_name: store.name,
      subscription_id: subscription?.id || "",
      plan_id: plan.id,
      plan_name: plan.name,
      amount,
      billing_cycle: change.billing_cycle,
      period_months: change.period_months,
      change_kind: change.kind,
      proration_credit: change.proration_credit,
      method: data.method,
      reference: data.reference || "",
      payer_name: data.payer_name || context.user.full_name || "",
      proof_url: data.proof_url || "",
      status: "pending",
    });

    if (subscription) {
      await db.SellerSubscription.update(subscription.id, {
        requested_plan_id: plan.id,
        requested_plan_name: plan.name,
      });
    }

    return { id: payment.id, amount };
  });