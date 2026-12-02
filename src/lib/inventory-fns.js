import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { pushNotification } from "@/lib/ledger.server";
import { effectiveThreshold, variantLabel } from "@/lib/stock-alerts.server";
import { emitStockWebhook } from "@/lib/webhook.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const money = (value) => Math.round(Number(value) || 0);

const leanMovement = (movement) => ({
  id: movement.id,
  product_id: movement.product_id,
  variant_id: movement.variant_id || "",
  product_name: movement.product_name || "",
  variant_label: movement.variant_label || "",
  type: movement.type,
  quantity: round(movement.quantity),
  stock_before: movement.stock_before ?? null,
  stock_after: movement.stock_after ?? null,
  unit_cost: movement.unit_cost ? money(movement.unit_cost) : null,
  reason: movement.reason || "",
  order_id: movement.order_id || "",
  order_number: movement.order_number || "",
  transfer_ref: movement.transfer_ref || "",
  created_by_name: movement.created_by_name || "",
  created_date: movement.created_date,
});

const withOrderNumbers = async (db, storeId, rows) => {
  const missing = [...new Set(rows.filter((row) => row.order_id && !row.order_number).map((row) => row.order_id))];
  if (!missing.length) return rows;
  const orders = asArray(
    await db.Order.filter({ store_id: storeId, id: { $in: missing } }, { limit: missing.length }).catch(() => []),
  );
  const numbers = new Map(orders.map((order) => [order.id, order.order_number || ""]));
  return rows.map((row) => ({ ...row, order_number: row.order_number || numbers.get(row.order_id) || "" }));
};

export const getInventory = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        productId: z.string().max(64).optional().nullable(),
        type: z.string().max(20).optional().nullable(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const input = data || {};
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "inventory.read");
    const canReadFinance = hasPermission(access, "finance.read");

    // الطلبات التي لم تُؤكَّد بعد هي وحدها «المحجوزة»: التأكيد يخصم الرصيد فعلياً.
    const [productPage, variantPage, pendingOrders] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { limit: 400 }),
      db.ProductVariant.filter({ store_id: store.id }, { limit: 500 }),
      db.Order.filter({ store_id: store.id, status: { $in: ["new", "pending"] } }, { limit: 400 }),
    ]);

    const pendingIds = asArray(pendingOrders).map((order) => order.id);
    const movementQuery = { store_id: store.id };
    if (input.productId) movementQuery.product_id = input.productId;
    if (input.type) movementQuery.type = input.type;

    const [movementPage, pendingItems, damagedAgg] = await Promise.all([
      db.InventoryMovement.filter(movementQuery, { sort: "-created_date", limit: 150 }),
      // OrderItem به قواعد قراءة على مستوى الحقل، لذا لا يقبل aggregate: نجمعها من صفحة قراءة.
      pendingIds.length
        ? db.OrderItem.filter({ store_id: store.id, order_id: { $in: pendingIds } }, { limit: 500 })
        : [],
      db.InventoryMovement.aggregate({
        query: { store_id: store.id, type: "damaged" },
        groupBy: "product_id",
        sum: ["quantity"],
      }),
    ]);

    const reservedByProduct = {};
    const reservedByVariant = {};
    asArray(pendingItems).forEach((item) => {
      const quantity = round(item.quantity);
      if (!item.product_id) return;
      reservedByProduct[item.product_id] = (reservedByProduct[item.product_id] || 0) + quantity;
      if (item.variant_id) reservedByVariant[item.variant_id] = (reservedByVariant[item.variant_id] || 0) + quantity;
    });
    const damagedByProduct = {};
    (damagedAgg?.rows ?? []).forEach((row) => {
      damagedByProduct[row.product_id] = round(row.sum_quantity);
    });

    const storeThreshold = round(store.low_stock_threshold ?? 5);
    const allVariants = asArray(variantPage);
    const reorder = [];

    const products = asArray(productPage).map((product) => {
      const tracked = product.track_inventory !== false;
      const cost = canReadFinance ? money(product.cost_price) : null;
      const productReserved = tracked ? reservedByProduct[product.id] || 0 : 0;
      const productThreshold = effectiveThreshold(store, product, null);
      const variants = allVariants
        .filter((variant) => variant.product_id === product.id)
        .map((variant) => {
          const stock = round(variant.stock_quantity);
          const reserved = tracked ? reservedByVariant[variant.id] || 0 : 0;
          const threshold = effectiveThreshold(store, product, variant);
          const available = Math.max(0, stock - reserved);
          if (tracked) {
            reorder.push({
              key: `v:${variant.id}`,
              product_id: product.id,
              variant_id: variant.id,
              product_name: product.name,
              label: variantLabel(variant),
              sku: variant.sku || product.sku || "",
              stock,
              available,
              threshold,
              unit_cost: cost,
              suggested: Math.max(threshold * 2 - available, 1),
            });
          }
          return {
            id: variant.id,
            label: variantLabel(variant),
            sku: variant.sku || "",
            stock_quantity: stock,
            reserved,
            available,
            low_stock_threshold: round(variant.low_stock_threshold),
            threshold,
            value: cost === null ? null : cost * stock,
            price_override: variant.price_override ?? null,
            is_active: variant.is_active !== false,
          };
        });

      if (tracked && !product.has_variants) {
        const stock = round(product.stock_quantity);
        const available = Math.max(0, stock - productReserved);
        reorder.push({
          key: `p:${product.id}`,
          product_id: product.id,
          variant_id: "",
          product_name: product.name,
          label: "",
          sku: product.sku || "",
          stock,
          available,
          threshold: productThreshold,
          unit_cost: cost,
          suggested: Math.max(productThreshold * 2 - available, 1),
        });
      }

      return {
        id: product.id,
        name: product.name,
        sku: product.sku || "",
        category_name: product.category_name || "",
        price: round(product.price),
        cost_price: cost,
        track_inventory: tracked,
        stock_quantity: round(product.stock_quantity),
        reserved: productReserved,
        available: Math.max(0, round(product.stock_quantity) - productReserved),
        low_stock_threshold: round(product.low_stock_threshold),
        threshold: productThreshold,
        damaged: damagedByProduct[product.id] || 0,
        has_variants: !!product.has_variants,
        is_active: product.is_active !== false,
        hide_when_out_of_stock: product.hide_when_out_of_stock === true,
        image: asArray(product.images)[0] || "",
        variants,
      };
    });

    const stats = products.reduce(
      (acc, product) => {
        acc.skus += 1;
        if (!product.track_inventory) {
          acc.untracked += 1;
          return acc;
        }
        acc.units += product.stock_quantity;
        acc.reserved += product.reserved;
        acc.available += product.available;
        acc.damaged += product.damaged;
        if (canReadFinance) {
          acc.value += (product.cost_price || 0) * product.stock_quantity;
          acc.retailValue += product.price * product.stock_quantity;
        }
        if (product.stock_quantity <= 0) acc.out += 1;
        else if (product.stock_quantity <= product.threshold) acc.low += 1;
        if (!product.is_active) acc.stopped += 1;
        return acc;
      },
      {
        skus: 0,
        units: 0,
        reserved: 0,
        available: 0,
        damaged: 0,
        value: 0,
        retailValue: 0,
        out: 0,
        low: 0,
        stopped: 0,
        untracked: 0,
      },
    );

    const reorderList = reorder
      .filter((item) => item.available <= item.threshold)
      .sort((a, b) => a.available - b.available || a.product_name.localeCompare(b.product_name));

    const movements = await withOrderNumbers(db, store.id, asArray(movementPage));
    // طلبات «أعلمني عند التوفر» — تُعرض للمالك ليطابقها مع الرصيد الحالي.
    const alertPage = await db.StockAlert
      .filter({ store_id: store.id }, { sort: "-created_date", limit: 200 })
      .catch(() => []);

    return {
      threshold: storeThreshold,
      inventory_tracking_enabled: store.inventory_tracking_enabled !== false,
      can_read_finance: canReadFinance,
      products,
      reorder: reorderList,
      movements: movements.map(leanMovement),
      alerts: asArray(alertPage).map((alert) => ({
        id: alert.id,
        product_id: alert.product_id,
        variant_id: alert.variant_id || "",
        product_name: alert.product_name || "",
        variant_label: alert.variant_label || "",
        phone: alert.phone || "",
        notified: alert.notified === true,
        created_date: alert.created_date,
      })),
      stats: canReadFinance ? stats : { ...stats, value: null, retailValue: null },
    };
  });

// تشغيل/إيقاف تتبّع المخزون للمتجر: عند الإيقاف لا يُخصم ولا يُمنع طلب بسبب الرصيد.
export const setInventoryTracking = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "store.manage");
    await base44.asServiceRole.entities.Store.update(store.id, {
      inventory_tracking_enabled: data.enabled,
    });
    return { inventory_tracking_enabled: data.enabled };
  });

const ADJUST_TYPES = ["in", "out", "adjustment", "damaged", "return"];
const REASON_REQUIRED = ["out", "adjustment", "damaged"];

export const adjustInventory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      variant_id: z.string().max(64).optional().nullable(),
      type: z.enum(ADJUST_TYPES),
      quantity: z.number().int().min(0).max(100000),
      unit_cost: z.number().min(0).max(10000000).optional().nullable(),
      reason: z.string().max(200).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");

    const reason = (data.reason || "").trim();
    if (REASON_REQUIRED.includes(data.type) && reason.length < 2) {
      throw new Error("سبب التسوية مطلوب لخصم أو تعديل الكمية");
    }

    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود في متجرك");

    let variant = null;
    if (data.variant_id) {
      variant = await db.ProductVariant.get(data.variant_id).catch(() => null);
      if (!variant || variant.product_id !== product.id) throw new Error("الخيار غير موجود لهذا المنتج");
    }

    const target = variant || product;
    const before = round(target.stock_quantity);
    const quantity = round(data.quantity);
    const entityName = data.variant_id ? "ProductVariant" : "Product";

    let after;
    if (data.type === "adjustment") after = quantity;
    else if (["out", "damaged"].includes(data.type)) after = before - quantity;
    else after = before + quantity;

    if (after < 0) {
      throw new Error(`الكمية المتوفرة ${before} فقط — لا يمكن أن يصبح المخزون سالباً`);
    }

    const unitCost = money(data.unit_cost);
    await db[entityName].updateMany({ id: target.id, stock_quantity: before }, { $set: { stock_quantity: after } });
    const check = await db[entityName].get(target.id);
    if (round(check.stock_quantity) !== after) {
      throw new Error("تم تعديل المخزون من طرف آخر في نفس الوقت. أعد المحاولة.");
    }

    // متوسط التكلفة المرجح: كل استلام بتكلفة يعيد حساب تكلفة المنتج.
    if (data.type === "in" && unitCost > 0) {
      const oldCost = money(product.cost_price);
      const nextCost = after > 0 ? Math.round((oldCost * before + unitCost * quantity) / after) : unitCost;
      await db.Product.update(product.id, { cost_price: nextCost });
    }

    if (variant) {
      const allVariants = asArray(await db.ProductVariant.filter({ product_id: product.id }));
      const total = allVariants.reduce((sum, item) => sum + round(item.stock_quantity), 0);
      await db.Product.update(product.id, { stock_quantity: total });
    }

    const threshold = effectiveThreshold(store, product, variant);
    const label = variant ? `${product.name} — ${variantLabel(variant)}` : product.name;

    await db.InventoryMovement.create({
      store_id: store.id,
      product_id: product.id,
      variant_id: variant?.id || "",
      product_name: product.name,
      variant_label: variant ? variantLabel(variant) : "",
      type: data.type,
      quantity: data.type === "adjustment" ? Math.abs(after - before) : quantity,
      stock_before: before,
      stock_after: after,
      unit_cost: unitCost,
      reason:
        reason ||
        (data.type === "in"
          ? "استلام بضاعة"
          : data.type === "damaged"
            ? "كمية تالفة"
            : data.type === "return"
              ? "إرجاع منتج"
              : "إخراج من المخزون"),
      created_by_name: context.user.full_name || context.user.email || "",
    });

    await emitStockWebhook({
      base44,
      store,
      product,
      quantity: variant ? product.stock_quantity : after,
      reason: reason || data.type,
    }).catch(() => null);

    // تنبيه عند الوصول إلى الحد الأدنى فقط، لا مع كل تعديل.
    const crossed = product.track_inventory !== false && after <= threshold && before > threshold;
    if (crossed) {
      await pushNotification(db, {
        store_id: store.id,
        type: after <= 0 ? "out_of_stock" : "low_stock",
        title: after <= 0 ? "نفد مخزون صنف" : "مخزون منخفض",
        message: `${label} — الرصيد الحالي ${after} (الحد ${threshold})`,
        link: "/inventory",
      });
    }

    return { stock_before: before, stock_after: after, threshold, alerted: crossed };
  });

export const transferStock = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      from_product_id: z.string().min(1).max(64),
      from_variant_id: z.string().max(64).optional().nullable(),
      to_product_id: z.string().min(1).max(64),
      to_variant_id: z.string().max(64).optional().nullable(),
      quantity: z.number().int().min(1).max(100000),
      reason: z.string().max(200).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");

    if (data.from_product_id === data.to_product_id && (data.from_variant_id || "") === (data.to_variant_id || "")) {
      throw new Error("اختر صنفين مختلفين للتحويل");
    }

    const [fromProduct, toProduct] = await Promise.all([
      db.Product.get(data.from_product_id).catch(() => null),
      db.Product.get(data.to_product_id).catch(() => null),
    ]);
    if (!fromProduct || fromProduct.store_id !== store.id) throw new Error("الصنف المصدر غير موجود في متجرك");
    if (!toProduct || toProduct.store_id !== store.id) throw new Error("الصنف الهدف غير موجود في متجرك");

    const fromVariant = data.from_variant_id
      ? await db.ProductVariant.get(data.from_variant_id).catch(() => null)
      : null;
    const toVariant = data.to_variant_id ? await db.ProductVariant.get(data.to_variant_id).catch(() => null) : null;
    if (data.from_variant_id && (!fromVariant || fromVariant.product_id !== fromProduct.id)) {
      throw new Error("خيار المصدر غير صالح");
    }
    if (data.to_variant_id && (!toVariant || toVariant.product_id !== toProduct.id)) {
      throw new Error("خيار الهدف غير صالح");
    }

    const quantity = round(data.quantity);
    const fromTarget = fromVariant || fromProduct;
    const fromEntity = fromVariant ? "ProductVariant" : "Product";
    const fromBefore = round(fromTarget.stock_quantity);
    if (fromBefore < quantity) {
      throw new Error(`الكمية المتوفرة ${fromBefore} فقط في الصنف المصدر`);
    }

    const claim = await db[fromEntity].updateMany(
      { id: fromTarget.id, stock_quantity: { $gte: quantity } },
      { $inc: { stock_quantity: -quantity } },
    );
    if (round(claim?.updated) !== 1) throw new Error("تعذر خصم الكمية من المصدر، أعد المحاولة");

    const toTarget = toVariant || toProduct;
    const toEntity = toVariant ? "ProductVariant" : "Product";
    const toBefore = round(toTarget.stock_quantity);
    await db[toEntity].updateMany({ id: toTarget.id }, { $inc: { stock_quantity: quantity } });

    const fromAfter = fromBefore - quantity;
    const toAfter = toBefore + quantity;
    const ref = `TR-${Date.now().toString(36).toUpperCase()}`;
    const actorName = context.user.full_name || context.user.email || "";
    const note = (data.reason || "").trim() || "تحويل بين الأصناف";

    for (const [product, variant, before, after, label] of [
      [fromProduct, fromVariant, fromBefore, fromAfter, "من"],
      [toProduct, toVariant, toBefore, toAfter, "إلى"],
    ]) {
      await db.InventoryMovement.create({
        store_id: store.id,
        product_id: product.id,
        variant_id: variant?.id || "",
        product_name: product.name,
        variant_label: variant ? variantLabel(variant) : "",
        type: "transfer",
        quantity,
        stock_before: before,
        stock_after: after,
        reason: `${note} — ${label} ${
          (variant ? product.name + " / " + variantLabel(variant) : product.name)
        }`,
        transfer_ref: ref,
        source_event: "manual_transfer",
        created_by_name: actorName,
      });
    }

    // إعادة حساب رصيد المنتج الإجمالي عند التعامل مع متغيرات.
    for (const product of [fromProduct, toProduct]) {
      const rows = asArray(await db.ProductVariant.filter({ product_id: product.id }));
      if (!rows.length) continue;
      const total = rows.reduce((sum, item) => sum + round(item.stock_quantity), 0);
      await db.Product.update(product.id, { stock_quantity: total });
    }

    await emitStockWebhook({ base44, store, product: fromProduct, quantity: fromAfter, reason: note }).catch(() => null);
    await emitStockWebhook({ base44, store, product: toProduct, quantity: toAfter, reason: note }).catch(() => null);

    return { transfer_ref: ref, from_after: fromAfter, to_after: toAfter };
  });

export const getItemHistory = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      product_id: z.string().min(1).max(64),
      variant_id: z.string().max(64).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.read");

    const query = { store_id: store.id, product_id: data.product_id };
    if (data.variant_id) query.variant_id = data.variant_id;
    const rows = asArray(await db.InventoryMovement.filter(query, { sort: "-created_date", limit: 60 }));
    const numbered = await withOrderNumbers(db, store.id, rows);
    return { movements: numbered.map(leanMovement) };
  });