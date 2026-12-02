import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { logAudit } from "@/lib/audit";
import { parseCsv, MAX_IMPORT_ROWS } from "@/lib/csv";
import { slugify } from "@/lib/constants";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const text = (value, max = 200) => String(value ?? "").trim().slice(0, max);

async function loadStore(context, permission = "products.read") {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { base44, db: base44.asServiceRole.entities, access, store: access.store };
}

const VariantInput = z.object({
  id: z.string().max(64).optional().nullable(),
  size: z.string().max(40).optional().default(""),
  color: z.string().max(40).optional().default(""),
  weight: z.string().max(40).optional().default(""),
  sku: z.string().max(60).optional().default(""),
  barcode: z.string().max(60).optional().default(""),
  stock_quantity: z.number().int().min(0).max(1000000).default(0),
  low_stock_threshold: z.number().int().min(0).max(1000000).optional().default(0),
  price_override: z.number().min(0).max(50000000).optional().nullable(),
  compare_at_price: z.number().min(0).max(50000000).optional().nullable(),
  weight_grams: z.number().min(0).max(1000000).optional().default(0),
  image_url: z.string().max(1000).optional().default(""),
  is_active: z.boolean().optional().default(true),
});

const Dimensions = z.object({
  length_cm: z.number().min(0).max(500).optional().default(0),
  width_cm: z.number().min(0).max(500).optional().default(0),
  height_cm: z.number().min(0).max(500).optional().default(0),
});

export const getProductEditorData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ product_id: z.string().max(64).optional().nullable() }).optional())
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadStore(context);
    const productId = data?.product_id || "";
    const [categories, wilayas, product, variants, productRows, crossRows] = await Promise.all([
      db.ProductCategory.filter({ store_id: store.id }, { sort: "sort_order", limit: 100 }),
      db.Wilaya.list("code", 60),
      productId ? db.Product.get(productId).catch(() => null) : Promise.resolve(null),
      productId ? db.ProductVariant.filter({ store_id: store.id, product_id: productId }, { limit: 300 }) : Promise.resolve([]),
      db.Product.filter({ store_id: store.id }, { sort: "name", limit: 300 }),
      productId
        ? db.ProductCrossSell.filter({ store_id: store.id, product_id: productId }, { sort: "position", limit: 20 })
        : Promise.resolve([]),
    ]);
    if (productId && (!product || product.store_id !== store.id)) {
      return { product: null, variants: [], categories: asArray(categories), wilayas: asArray(wilayas), store: null };
    }
    const canReadFinance = hasPermission(access, "finance.read");
    const allProducts = asArray(productRows);
    const brands = [...new Set(allProducts.map((row) => String(row.brand || "").trim()).filter(Boolean))].slice(0, 60);
    return {
      product: product
        ? { ...product, cost_price: canReadFinance ? product.cost_price ?? 0 : undefined }
        : null,
      variants: asArray(variants),
      categories: asArray(categories),
      wilayas: asArray(wilayas),
      brands,
      all_products: allProducts
        .filter((row) => row.id !== productId)
        .map((row) => ({ id: row.id, name: row.name || "", price: round(row.price), image: (row.images || [])[0] || "" }))
        .slice(0, 200),
      cross_sell_ids: asArray(crossRows).map((row) => row.related_id).filter(Boolean),
      can_read_finance: canReadFinance,
      can_write_finance: hasPermission(access, "finance.write"),
      can_write: hasPermission(access, "products.write"),
      store: { id: store.id, name: store.name, slug: store.slug, default_delivery_fee: round(store.default_delivery_fee) },
    };
  });

export const checkProductSlug = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ slug: z.string().min(1).max(100), product_id: z.string().max(64).optional().nullable() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await loadStore(context);
    const slug = text(data.slug, 100);
    const clash = asArray(await db.Product.filter({ store_id: store.id, slug }, { limit: 3 })).find(
      (row) => row.id !== (data.product_id || ""),
    );
    return { slug, available: !clash };
  });

const ProductInput = z.object({
  id: z.string().max(64).optional().nullable(),
  name: z.string().min(2).max(120),
  slug: z.string().min(1).max(100),
  short_description: z.string().max(300).optional().default(""),
  description: z.string().max(20000).optional().default(""),
  brand: z.string().max(60).optional().default(""),
  features: z.array(z.string().max(160)).max(10).optional().default([]),
  custom_fields: z.array(z.object({ name: z.string().max(60), value: z.string().max(200) })).max(12).optional().default([]),
  free_delivery: z.boolean().optional().default(false),
  coupon_code: z.string().max(24).optional().default(""),
  max_quantity_per_order: z.number().int().min(0).max(1000).optional().default(0),
  follow_store_settings: z.boolean().optional().default(true),
  images: z.array(z.string().max(1000)).max(10).optional().default([]),
  image_alts: z.array(z.string().max(160)).max(10).optional().default([]),
  video_url: z.string().max(1000).optional().default(""),
  price: z.number().min(0).max(50000000),
  compare_at_price: z.number().min(0).max(50000000).optional().default(0),
  wholesale_price: z.number().min(0).max(50000000).optional().default(0),
  quantity_prices: z.array(z.object({
    min_quantity: z.number().int().min(2).max(100000),
    price: z.number().min(0).max(50000000),
    label: z.string().max(40).optional().default(""),
    badge: z.string().max(24).optional().default(""),
  })).max(20).optional().default([]),
  cost_price: z.number().min(0).max(50000000).optional(),
  sku: z.string().max(60).optional().default(""),
  barcode: z.string().max(60).optional().default(""),
  category_id: z.string().max(64).optional().default(""),
  tags: z.array(z.string().max(30)).max(20).optional().default([]),
  groups: z.array(z.string().max(40)).max(20).optional().default([]),
  is_featured: z.boolean().optional().default(false),
  track_inventory: z.boolean().optional().default(true),
  stock_quantity: z.number().int().min(0).max(1000000).optional().default(0),
  low_stock_threshold: z.number().int().min(0).max(1000000).optional().default(0),
  hide_when_out_of_stock: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
  publish_status: z.enum(["draft", "published", "scheduled"]).optional(),
  publish_at: z.string().max(40).optional().default(""),
  has_variants: z.boolean().optional().default(false),
  variants: z.array(VariantInput).max(200).optional().default([]),
  weight_grams: z.number().min(0).max(1000000).optional().default(0),
  dimensions: Dimensions.optional(),
  excluded_wilayas: z.array(z.string().max(8)).max(60).optional().default([]),
  custom_delivery_fee: z.number().min(0).max(100000).optional().default(0),
  seo_title: z.string().max(70).optional().default(""),
  seo_description: z.string().max(180).optional().default(""),
  share_image: z.string().max(1000).optional().default(""),
  cross_sell_ids: z.array(z.string().max(64)).max(8).optional().default([]),
});

export const saveProductEditor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(ProductInput)
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadStore(context, "products.write");
    await assertPlanFeature(db, store.id, "products");

    const existing = data.id ? await db.Product.get(data.id).catch(() => null) : null;
    if (data.id && (!existing || existing.store_id !== store.id)) {
      throw Object.assign(new Error("المنتج غير موجود في متجرك"), { status: 404 });
    }
    const canWriteFinance = hasPermission(access, "finance.write");

    // رابط المنتج إلزامي وفريد داخل المتجر: لا فراغ ولا تكرار.
    const slug = text(data.slug || slugify(data.name), 100);
    if (!slug) throw new Error("رابط المنتج (slug) مطلوب");
    const slugClash = asArray(await db.Product.filter({ store_id: store.id, slug }, { limit: 3 })).find(
      (row) => row.id !== (existing?.id || ""),
    );
    if (slugClash) {
      throw Object.assign(new Error(`رابط المنتج «${slug}» مستخدم بالفعل — اختر رابطاً آخر`), { status: 409 });
    }

    if (!existing) {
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

    const variants = data.has_variants ? data.variants : [];
    const currentVariants = existing
      ? asArray(await db.ProductVariant.filter({ store_id: store.id, product_id: existing.id }, { limit: 300 }))
      : [];
    const currentById = new Map(currentVariants.map((item) => [item.id, item]));
    for (const item of variants) {
      if (item.id && !currentById.has(item.id)) throw new Error("أحد خيارات المنتج غير صالح");
    }

    const totalStock = data.has_variants
      ? variants.reduce((sum, item) => sum + item.stock_quantity, 0)
      : data.track_inventory
        ? data.stock_quantity
        : 0;

    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      slug,
      short_description: text(data.short_description, 300),
      description: String(data.description || "").slice(0, 20000),
      brand: text(data.brand, 60),
      features: (data.features || []).map((item) => text(item, 160)).filter(Boolean).slice(0, 10),
      custom_fields: (data.custom_fields || [])
        .map((row) => ({ name: text(row.name, 60), value: text(row.value, 200) }))
        .filter((row) => row.name && row.value)
        .slice(0, 12),
      free_delivery: data.free_delivery === true,
      coupon_code: text(data.coupon_code, 24).toUpperCase(),
      max_quantity_per_order: round(data.max_quantity_per_order),
      follow_store_settings: data.follow_store_settings !== false,
      images: (data.images || []).filter(Boolean).slice(0, 10),
      image_alts: (data.image_alts || []).slice(0, (data.images || []).filter(Boolean).length).map((alt) => text(alt, 160)),
      video_url: text(data.video_url, 1000),
      price: round(data.price),
      compare_at_price: round(data.compare_at_price),
      wholesale_price: round(data.wholesale_price),
      quantity_prices: (data.quantity_prices || []).map((tier) => ({
        min_quantity: tier.min_quantity,
        price: round(tier.price),
        label: text(tier.label, 40),
        badge: text(tier.badge, 24),
      })),
      sku: text(data.sku, 60),
      barcode: text(data.barcode, 60),
      category_id: data.category_id || "",
      category_name: categoryName,
      tags: [...new Set((data.tags || []).map((tag) => text(tag, 30)).filter(Boolean))].slice(0, 20),
      groups: [...new Set((data.groups || []).map((group) => text(group, 40)).filter(Boolean))].slice(0, 20),
      is_featured: data.is_featured === true,
      track_inventory: data.track_inventory !== false,
      stock_quantity: totalStock,
      low_stock_threshold: round(data.low_stock_threshold),
      hide_when_out_of_stock: data.hide_when_out_of_stock === true,
      is_active: data.publish_status ? data.publish_status !== "draft" : data.is_active !== false,
      publish_status: data.publish_status || (data.is_active !== false ? "published" : "draft"),
      publish_at: text(data.publish_at, 40),
      has_variants: data.has_variants === true,
      sizes: [...new Set(variants.map((item) => text(item.size, 40)).filter(Boolean))],
      colors: [...new Set(variants.map((item) => text(item.color, 40)).filter(Boolean))],
      weights: [...new Set(variants.map((item) => text(item.weight, 40)).filter(Boolean))],
      weight_grams: round(data.weight_grams),
      dimensions: {
        length_cm: round(data.dimensions?.length_cm),
        width_cm: round(data.dimensions?.width_cm),
        height_cm: round(data.dimensions?.height_cm),
      },
      excluded_wilayas: [...new Set(data.excluded_wilayas || [])],
      custom_delivery_fee: round(data.custom_delivery_fee),
      seo_title: text(data.seo_title, 70),
      seo_description: text(data.seo_description, 180),
      share_image: text(data.share_image, 1000),
    };
    if (canWriteFinance && data.cost_price !== undefined) {
      payload.cost_price = round(data.cost_price);
    }

    const saved = existing
      ? await db.Product.update(existing.id, payload)
      : await db.Product.create(payload);

    const keptIds = new Set();
    for (const item of variants) {
      const variantPayload = {
        store_id: store.id,
        product_id: saved.id,
        size: text(item.size, 40),
        color: text(item.color, 40),
        weight: text(item.weight, 40),
        sku: text(item.sku, 60),
        barcode: text(item.barcode, 60),
        stock_quantity: item.stock_quantity,
        low_stock_threshold: round(item.low_stock_threshold),
        price_override: item.price_override === undefined || item.price_override === null ? null : round(item.price_override),
        compare_at_price: item.compare_at_price === undefined || item.compare_at_price === null ? 0 : round(item.compare_at_price),
        weight_grams: round(item.weight_grams),
        image_url: text(item.image_url, 1000),
        is_active: item.is_active !== false,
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

    // البيع المتقاطع: منتجات تُقترح مع هذا المنتج وبعد إضافته للسلة.
    const crossIds = [...new Set((data.cross_sell_ids || []).filter((id) => id && id !== saved.id))].slice(0, 8);
    const existingCross = asArray(
      await db.ProductCrossSell.filter({ store_id: store.id, product_id: saved.id }, { limit: 20 }),
    );
    if (crossIds.length) {
      const validCross = asArray(
        await db.Product.filter({ store_id: store.id, id: { $in: crossIds } }, { limit: 10 }),
      ).map((row) => row.id);
      await db.ProductCrossSell.deleteMany({ store_id: store.id, product_id: saved.id });
      if (validCross.length) {
        await db.ProductCrossSell.bulkCreate(
          validCross.map((relatedId, index) => ({
            store_id: store.id,
            product_id: saved.id,
            related_id: relatedId,
            position: index,
          })),
        );
      }
    } else if (existingCross.length) {
      await db.ProductCrossSell.deleteMany({ store_id: store.id, product_id: saved.id });
    }

    await logAudit(db, {
      storeId: store.id,
      user: context.user,
      access,
      action: existing ? "product.update" : "product.create",
      entityType: "Product",
      entityId: saved.id,
      summary: `${existing ? "تعديل" : "إضافة"} المنتج: ${payload.name}`,
      meta: { price: payload.price, variants: variants.length, is_active: payload.is_active },
    });

    return { id: saved.id, variants_count: variants.length };
  });

export const duplicateProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ product_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadStore(context, "products.write");
    await assertPlanFeature(db, store.id, "products");
    await assertPlanCapacity(db, store.id, {
      featureKey: "products", entityName: "Product", limitKey: "max_products", label: "منتج",
    });

    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw Object.assign(new Error("المنتج غير موجود"), { status: 404 });
    const variants = asArray(await db.ProductVariant.filter({ store_id: store.id, product_id: product.id }, { limit: 300 }));

    const { id, created_date, updated_date, created_by_id, sold_count, ...rest } = product;
    const copy = await db.Product.create({
      ...rest,
      name: `${product.name} (نسخة)`.slice(0, 120),
      slug: `${slugify(product.slug || product.name)}-copy-${Math.random().toString(36).slice(2, 5)}`.slice(0, 100),
      is_active: false,
      publish_status: "draft",
      sold_count: 0,
    });

    for (const variant of variants) {
      const { id: variantId, created_date: c, updated_date: u, created_by_id: cb, ...variantRest } = variant;
      await db.ProductVariant.create({ ...variantRest, product_id: copy.id });
    }

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "product.duplicate", entityType: "Product", entityId: copy.id,
      summary: `نسخ المنتج ${product.name}`,
    });
    return { id: copy.id };
  });

export const bulkUpdateProducts = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      ids: z.array(z.string().max(64)).min(1).max(200),
      action: z.enum(["set_active", "set_price", "add_tags", "remove_tags", "set_category"]),
      is_active: z.boolean().optional(),
      price_mode: z.enum(["set", "increase_percent", "decrease_percent"]).optional(),
      price_value: z.number().min(0).max(50000000).optional(),
      tags: z.array(z.string().max(30)).max(10).optional(),
      category_id: z.string().max(64).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadStore(context, "products.write");
    const products = [];
    for (const id of data.ids) {
      const product = await db.Product.get(id).catch(() => null);
      if (product && product.store_id === store.id) products.push(product);
    }
    if (!products.length) throw new Error("لم يتم العثور على منتجات صالحة");

    let categoryName = "";
    if (data.action === "set_category" && data.category_id) {
      const category = await db.ProductCategory.get(data.category_id).catch(() => null);
      if (!category || category.store_id !== store.id) throw new Error("الفئة غير صالحة");
      categoryName = category.name || "";
    }

    const updates = products.map((product) => {
      if (data.action === "set_active") {
        return {
          id: product.id,
          is_active: data.is_active === true,
          publish_status: data.is_active === true ? "published" : "draft",
        };
      }
      if (data.action === "set_price") {
        const base = Number(product.price) || 0;
        const value = Number(data.price_value) || 0;
        const next =
          data.price_mode === "increase_percent" ? Math.round(base * (1 + value / 100))
          : data.price_mode === "decrease_percent" ? Math.round(base * (1 - value / 100))
          : Math.round(value);
        return { id: product.id, price: Math.max(0, next) };
      }
      if (data.action === "add_tags") {
        return { id: product.id, tags: [...new Set([...(product.tags || []), ...(data.tags || [])])].slice(0, 20) };
      }
      if (data.action === "remove_tags") {
        return { id: product.id, tags: (product.tags || []).filter((tag) => !(data.tags || []).includes(tag)) };
      }
      return { id: product.id, category_id: data.category_id || "", category_name: categoryName };
    });

    await db.Product.bulkUpdate(updates);
    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: `product.bulk_${data.action}`, entityType: "Product",
      summary: `إجراء جماعي (${data.action}) على ${updates.length} منتج`,
      severity: "warning",
      meta: { ids: updates.map((item) => item.id).slice(0, 50) },
    });
    return { updated: updates.length };
  });

const CSV_COLUMNS = [
  "name", "slug", "sku", "barcode", "category", "price", "compare_at_price", "cost_price",
  "stock", "track_inventory", "is_active", "tags", "short_description", "description",
  "seo_title", "seo_description", "images", "video_url", "weight_grams",
  "length_cm", "width_cm", "height_cm", "excluded_wilayas", "custom_delivery_fee",
  "variant_size", "variant_color", "variant_weight", "variant_sku", "variant_barcode",
  "variant_price", "variant_stock", "variant_image",
];

const csvCell = (value) => {
  const raw = value === undefined || value === null ? "" : String(value);
  return /[",\n;]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
};

export const exportProductsCsv = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, access, store } = await loadStore(context);
    const canReadFinance = hasPermission(access, "finance.read");
    const products = asArray(await db.Product.filter({ store_id: store.id }, { sort: "name", limit: 2000 }));
    const variants = asArray(await db.ProductVariant.filter({ store_id: store.id }, { limit: 4000 }));
    const byProduct = variants.reduce((map, variant) => {
      const key = variant.product_id || "";
      (map[key] ||= []).push(variant);
      return map;
    }, {});

    const lines = [CSV_COLUMNS.join(",")];
    for (const product of products) {
      const base = {
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        barcode: product.barcode,
        category: product.category_name,
        price: product.price,
        compare_at_price: product.compare_at_price,
        cost_price: canReadFinance ? product.cost_price ?? "" : "",
        stock: product.stock_quantity,
        track_inventory: product.track_inventory !== false,
        is_active: product.is_active !== false,
        tags: (product.tags || []).join("|"),
        short_description: product.short_description,
        description: product.description,
        seo_title: product.seo_title,
        seo_description: product.seo_description,
        images: (product.images || []).join("|"),
        video_url: product.video_url,
        weight_grams: product.weight_grams,
        length_cm: product.dimensions?.length_cm,
        width_cm: product.dimensions?.width_cm,
        height_cm: product.dimensions?.height_cm,
        excluded_wilayas: (product.excluded_wilayas || []).join("|"),
        custom_delivery_fee: product.custom_delivery_fee,
      };
      const productVariants = byProduct[product.id] || [];
      if (!productVariants.length) {
        lines.push(CSV_COLUMNS.map((key) => csvCell(base[key])).join(","));
        continue;
      }
      for (const variant of productVariants) {
        lines.push(CSV_COLUMNS.map((key) => {
          if (key === "variant_size") return csvCell(variant.size);
          if (key === "variant_color") return csvCell(variant.color);
          if (key === "variant_weight") return csvCell(variant.weight);
          if (key === "variant_sku") return csvCell(variant.sku);
          if (key === "variant_barcode") return csvCell(variant.barcode);
          if (key === "variant_price") return csvCell(variant.price_override);
          if (key === "variant_stock") return csvCell(variant.stock_quantity);
          if (key === "variant_image") return csvCell(variant.image_url);
          return csvCell(base[key]);
        }).join(","));
      }
    }

    return {
      filename: `products-${new Date().toISOString().slice(0, 10)}.csv`,
      csv: lines.join("\n"),
      count: products.length,
    };
  });

const truthy = (value) => ["1", "true", "yes", "y", "نعم", "نشط"].includes(String(value ?? "").trim().toLowerCase());
const numberish = (value) => {
  const cleaned = String(value ?? "").replace(/[^\d.-]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
};
const splitList = (value) => String(value ?? "").split(/[|,]/).map((item) => item.trim()).filter(Boolean);

export const importProductsCsv = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ csv: z.string().min(1).max(2000000), update_existing: z.boolean().optional().default(true) }))
  .handler(async ({ data, context }) => {
    const { db, access, store } = await loadStore(context, "imports.write");
    await assertPlanFeature(db, store.id, "products");

    const { headers, rows } = parseCsv(data.csv);
    if (!headers.length) throw new Error("الملف لا يحتوي على رأس أعمدة صالح");
    if (!headers.includes("name")) throw new Error("عمود name مطلوب في الملف");
    if (rows.length > MAX_IMPORT_ROWS) throw new Error(`الحد الأقصى ${MAX_IMPORT_ROWS} صفاً في المرة`);

    const categories = asArray(await db.ProductCategory.filter({ store_id: store.id }, { limit: 200 }));
    const existingProducts = asArray(await db.Product.filter({ store_id: store.id }, { limit: 2000 }));
    const bySlug = new Map(existingProducts.map((product) => [product.slug, product]));
    const bySku = new Map(existingProducts.filter((product) => product.sku).map((product) => [product.sku, product]));

    const grouped = new Map();
    const errors = [];
    rows.forEach((row, index) => {
      const record = {};
      headers.forEach((header, column) => { record[header] = row[column] ?? ""; });
      const name = text(record.name, 120);
      if (!name) {
        errors.push(`الصف ${index + 2}: الاسم مطلوب`);
        return;
      }
      const slug = text(record.slug || slugify(name), 100) || `product-${Date.now()}-${index}`;
      const key = slug;
      if (!grouped.has(key)) {
        grouped.set(key, {
          name, slug,
          sku: text(record.sku, 60),
          barcode: text(record.barcode, 60),
          category: text(record.category, 80),
          price: numberish(record.price),
          compare_at_price: numberish(record.compare_at_price),
          cost_price: numberish(record.cost_price),
          stock: numberish(record.stock),
          track_inventory: record.track_inventory === "" ? true : truthy(record.track_inventory),
          is_active: record.is_active === "" ? true : truthy(record.is_active),
          tags: splitList(record.tags),
          short_description: text(record.short_description, 300),
          description: String(record.description || "").slice(0, 20000),
          seo_title: text(record.seo_title, 70),
          seo_description: text(record.seo_description, 180),
          images: splitList(record.images),
          video_url: text(record.video_url, 1000),
          weight_grams: numberish(record.weight_grams),
          dimensions: {
            length_cm: numberish(record.length_cm),
            width_cm: numberish(record.width_cm),
            height_cm: numberish(record.height_cm),
          },
          excluded_wilayas: splitList(record.excluded_wilayas),
          custom_delivery_fee: numberish(record.custom_delivery_fee),
          variants: [],
        });
      }
      const variantSize = text(record.variant_size, 40);
      const variantColor = text(record.variant_color, 40);
      const variantWeight = text(record.variant_weight, 40);
      if (variantSize || variantColor || variantWeight) {
        grouped.get(key).variants.push({
          size: variantSize,
          color: variantColor,
          weight: variantWeight,
          sku: text(record.variant_sku, 60),
          barcode: text(record.variant_barcode, 60),
          price_override: record.variant_price === "" ? null : numberish(record.variant_price),
          stock_quantity: numberish(record.variant_stock),
          image_url: text(record.variant_image, 1000),
          is_active: true,
        });
      }
    });

    let created = 0;
    let updated = 0;
    const canWriteFinance = hasPermission(access, "finance.write");

    for (const entry of grouped.values()) {
      const existing = bySlug.get(entry.slug) || (entry.sku ? bySku.get(entry.sku) : null);
      if (existing && !data.update_existing) continue;

      const category = categories.find((item) => item.name === entry.category);
      const variants = entry.variants;
      const payload = {
        store_id: store.id,
        name: entry.name,
        slug: existing ? existing.slug : entry.slug,
        sku: entry.sku,
        barcode: entry.barcode,
        category_id: category?.id || existing?.category_id || "",
        category_name: category?.name || existing?.category_name || "",
        price: entry.price || existing?.price || 0,
        compare_at_price: entry.compare_at_price,
        stock_quantity: variants.length ? variants.reduce((sum, item) => sum + item.stock_quantity, 0) : entry.stock,
        track_inventory: entry.track_inventory,
        is_active: entry.is_active,
        tags: entry.tags,
        short_description: entry.short_description,
        description: entry.description,
        seo_title: entry.seo_title,
        seo_description: entry.seo_description,
        images: entry.images,
        video_url: entry.video_url,
        weight_grams: entry.weight_grams,
        dimensions: entry.dimensions,
        excluded_wilayas: entry.excluded_wilayas,
        custom_delivery_fee: entry.custom_delivery_fee,
        has_variants: variants.length > 0,
        sizes: [...new Set(variants.map((item) => item.size).filter(Boolean))],
        colors: [...new Set(variants.map((item) => item.color).filter(Boolean))],
        weights: [...new Set(variants.map((item) => item.weight).filter(Boolean))],
      };
      if (canWriteFinance && entry.cost_price) payload.cost_price = entry.cost_price;

      const saved = existing
        ? await db.Product.update(existing.id, payload)
        : await db.Product.create(payload);
      if (existing) updated += 1;
      else {
        created += 1;
        bySlug.set(saved.slug, saved);
      }

      if (variants.length) {
        const current = existing
          ? asArray(await db.ProductVariant.filter({ store_id: store.id, product_id: saved.id }, { limit: 300 }))
          : [];
        const currentByKey = new Map(current.map((item) => [`${item.size}|${item.color}|${item.weight}`, item]));
        for (const variant of variants) {
          const key = `${variant.size}|${variant.color}|${variant.weight}`;
          const match = currentByKey.get(key);
          if (match) {
            await db.ProductVariant.update(match.id, { ...variant, product_id: saved.id, store_id: store.id });
            currentByKey.delete(key);
          } else {
            await db.ProductVariant.create({ ...variant, product_id: saved.id, store_id: store.id });
          }
        }
      }
    }

    await logAudit(db, {
      storeId: store.id, user: context.user, access,
      action: "product.import", entityType: "Product",
      summary: `استيراد ${created} منتج جديد وتحديث ${updated} منتج من CSV`,
      severity: "warning",
      meta: { created, updated, rows: rows.length },
    });

    return { created, updated, errors: errors.slice(0, 20), rows: rows.length };
  });