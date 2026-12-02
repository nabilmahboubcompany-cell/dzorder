import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { deductOrderStock, restoreOrderStock } from "@/lib/inventory-ledger.server";
import { validateOrderStock } from "@/lib/order-stock";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const updatedCount = (res) => Number(res?.updated ?? res?.updated_count ?? res?.modified ?? 0) || 0;
const nowIso = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const NO_PRODUCT = "لم يُعثر على المنتج";

const fail = (message, code, status = 400) => Object.assign(new Error(message), { status, code });
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const variantLabel = (variant) =>
  [variant?.size, variant?.color, variant?.weight].filter(Boolean).join(" / ");

const leanProduct = (product) => ({
  id: product.id,
  name: product.name || "",
  price: round(product.price),
  cost_price: round(product.cost_price),
  stock_quantity: round(product.stock_quantity),
  track_inventory: product.track_inventory !== false,
  has_variants: product.has_variants === true,
  sku: product.sku || "",
  barcode: product.barcode || "",
  category_name: product.category_name || "",
  image: asArray(product.images)[0] || "",
});

const leanVariant = (variant) => ({
  id: variant.id,
  product_id: variant.product_id,
  label: variantLabel(variant),
  price: round(variant.price_override),
  has_price: variant.price_override !== undefined && variant.price_override !== null,
  stock_quantity: round(variant.stock_quantity),
  barcode: variant.barcode || "",
  sku: variant.sku || "",
});

async function variantsFor(db, storeId, productIds) {
  const ids = [...new Set(productIds.filter(Boolean))];
  if (!ids.length) return [];
  return asArray(
    await db.ProductVariant.filter(
      { store_id: storeId, product_id: { $in: ids } },
      { limit: Math.min(300, ids.length * 8) },
    ).catch(() => []),
  );
}

const cashExpectedOf = (sales) =>
  round(
    asArray(sales)
      .filter((sale) => sale.method === "cash" && sale.status === "completed")
      .reduce((sum, sale) => sum + round(sale.total), 0),
  );

async function nextReceiptNo(db, storeId) {
  const last = asArray(await db.PosSale.filter({ store_id: storeId }, { sort: "-created_date", limit: 1 }))[0];
  const parsed = Number(String(last?.receipt_no || "").replace(/\D/g, ""));
  let n = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    n += 1;
    const candidate = `POS-${String(n).padStart(5, "0")}`;
    const clash = asArray(
      await db.PosSale.filter({ store_id: storeId, receipt_no: candidate }, { limit: 1 }).catch(() => []),
    )[0];
    if (!clash) return candidate;
  }
  return `POS-${Date.now().toString().slice(-6)}`;
}

const ledgerMethod = (method) => (method === "card" ? "transfer" : "cash");

/** The single income entry of a POS sale, created once per receipt. */
async function ensureSaleLedger(db, sale, notes) {
  const existing = asArray(
    await db.LedgerEntry.filter(
      { store_id: sale.store_id, reference: sale.receipt_no, source: "pos_sale", direction: "income" },
      { limit: 1 },
    ).catch(() => []),
  )[0];
  if (existing) return existing;
  return db.LedgerEntry.create({
    store_id: sale.store_id,
    direction: "income",
    category: "order_revenue",
    title: `بيع نقطة البيع ${sale.receipt_no}`,
    amount: round(sale.total),
    entry_date: today(),
    payment_method: ledgerMethod(sale.method),
    reference: sale.receipt_no,
    notes: [notes, sale.customer_phone ? `هاتف: ${sale.customer_phone}` : ""].filter(Boolean).join(" — "),
    source: "pos_sale",
    settled: sale.method !== "credit",
    history: [`${nowIso()} — ${sale.cashier_email || "نقطة البيع"}: إنشاء تلقائي من نقطة البيع`],
  });
}

/**
 * Explicit oversell: the cashier confirmed selling beyond the balance, so the
 * balance is clamped at zero and the movement still records what really left.
 */
async function oversellDeduct({ db, storeId, sale, items, actorName }) {
  for (const item of items) {
    const entity = item.variant_id ? db.ProductVariant : db.Product;
    const filter = item.variant_id
      ? { id: item.variant_id, store_id: storeId, product_id: item.product_id }
      : { id: item.product_id, store_id: storeId };
    const before = asArray(await entity.filter(filter, { limit: 1 }).catch(() => []))[0];
    await entity.updateMany(filter, { $set: { stock_quantity: 0 } }).catch(() => null);
    await db.InventoryMovement.create({
      store_id: storeId,
      product_id: item.product_id,
      variant_id: item.variant_id || "",
      product_name: item.product_name,
      variant_label: item.variant_label || "",
      type: "out",
      quantity: item.quantity,
      stock_before: before ? round(before.stock_quantity) : 0,
      stock_after: 0,
      reason: `بيع نقطة البيع ${sale.receipt_no} يتجاوز المخزون (تأكيد صريح)`,
      order_id: sale.id,
      order_number: sale.receipt_no,
      source_event: "pos_sale",
      idempotency_key: `deduct:${sale.id}:${item.product_id}:${item.variant_id || "base"}`,
      created_by_name: actorName || "",
    }).catch(() => null);
  }
}

export const getPosWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    const emptyPermissions = { sell: false, discount: false, void: false, close: false };
    if (!store) {
      return { store: null, session: null, products: [], wallets: [], locations: [], permissions: emptyPermissions };
    }
    requirePermission(access, "products.read");

    const canSell = hasPermission(access, "orders.write");
    const [sessionRows, walletRows, locationRows, productPage] = await Promise.all([
      db.PosSession.filter({ store_id: store.id, status: "open" }, { sort: "-created_date", limit: 1 }),
      db.Wallet.filter({ store_id: store.id, is_active: true }, { limit: 40 }),
      db.StockLocation.filter({ store_id: store.id, is_active: true }, { limit: 40 }),
      db.Product.filter({ store_id: store.id, is_active: true }, { sort: "-created_date", limit: 80 }),
    ]);

    const session = asArray(sessionRows)[0] || null;
    const products = asArray(productPage);
    const variants = await variantsFor(
      db,
      store.id,
      products.filter((product) => product.has_variants).map((product) => product.id),
    );
    const sessionSales = session
      ? asArray(
          await db.PosSale.filter(
            { store_id: store.id, session_id: session.id, status: "completed" },
            { limit: 300 },
          ).catch(() => []),
        )
      : [];

    return {
      store: {
        id: store.id,
        name: store.name || "",
        currency: store.currency || "DZD",
        inventory_tracking_enabled: store.inventory_tracking_enabled !== false,
      },
      session: session
        ? {
            ...session,
            cash_expected: cashExpectedOf(sessionSales),
            sales_count: sessionSales.length,
            total: round(sessionSales.reduce((sum, sale) => sum + round(sale.total), 0)),
          }
        : null,
      wallets: asArray(walletRows).map((wallet) => ({
        id: wallet.id,
        name: wallet.name || "",
        type: wallet.type || "cash",
        is_default: wallet.is_default === true,
      })),
      locations: asArray(locationRows).map((location) => ({
        id: location.id,
        name: location.name || "",
        is_default: location.is_default === true,
      })),
      products: products.map((product) => ({
        ...leanProduct(product),
        variants: variants
          .filter((variant) => variant.product_id === product.id)
          .map(leanVariant),
      })),
      permissions: { sell: canSell, discount: canSell, void: canSell, close: canSell },
    };
  });

export const searchPosProducts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ term: z.string().max(80).optional().nullable() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return [];
    requirePermission(access, "products.read");

    const term = String(data?.term || "").trim();
    const query = { store_id: access.store.id, is_active: true };
    if (term) {
      const safe = escapeRegex(term);
      query.$or = [
        { name: { $regex: safe, $options: "i" } },
        { sku: { $regex: safe, $options: "i" } },
        { barcode: term },
      ];
    }
    const rows = asArray(await db.Product.filter(query, { sort: "-created_date", limit: 40 }));
    const variants = await variantsFor(
      db,
      access.store.id,
      rows.filter((product) => product.has_variants).map((product) => product.id),
    );
    return rows.map((product) => ({
      ...leanProduct(product),
      variants: variants.filter((variant) => variant.product_id === product.id).map(leanVariant),
    }));
  });

export const posOpenSession = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      stock_location_id: z.string().max(64).optional().nullable(),
      wallet_id: z.string().max(64).optional().nullable(),
      terminal: z.string().max(40).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
    requirePermission(access, "orders.write");

    const open = asArray(
      await db.PosSession.filter({ store_id: access.store.id, status: "open" }, { limit: 1 }),
    )[0];
    if (open) return open;

    return db.PosSession.create({
      store_id: access.store.id,
      terminal: String(data?.terminal || "POS-1").slice(0, 40),
      stock_location_id: data?.stock_location_id || "",
      wallet_id: data?.wallet_id || "",
      opened_by: context.user.email || "",
      status: "open",
      opened_at: nowIso(),
      cash_expected: 0,
      cash_counted: 0,
      difference: 0,
    });
  });

export const posCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      session_id: z.string().min(1).max(64),
      method: z.enum(["cash", "card", "credit"]),
      lines: z
        .array(
          z.object({
            product_id: z.string().min(1).max(64),
            variant_id: z.string().max(64).optional().nullable(),
            qty: z.number().int().min(1).max(999),
            discount: z.number().min(0).max(1_000_000).optional().nullable(),
          }),
        )
        .min(1)
        .max(60),
      discount: z.number().min(0).max(10_000_000).optional().nullable(),
      paid: z.number().min(0).max(100_000_000).optional().nullable(),
      customer_phone: z.string().max(30).optional().nullable(),
      notes: z.string().max(500).optional().nullable(),
      idempotency_key: z.string().min(6).max(80),
      allow_oversell: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
    requirePermission(access, "orders.write");

    const session = await db.PosSession.get(data.session_id).catch(() => null);
    if (!session || session.store_id !== store.id) throw fail("الجلسة غير موجودة", "NOT_FOUND", 404);
    if (session.status !== "open") throw fail("الجلسة مغلقة، ابدأ جلسة جديدة", "SESSION_CLOSED", 409);

    const duplicate = asArray(
      await db.PosSale.filter(
        { store_id: store.id, idempotency_key: data.idempotency_key },
        { limit: 1 },
      ).catch(() => []),
    )[0];
    if (duplicate) {
      await ensureSaleLedger(db, duplicate, data.notes || "").catch(() => null);
      const lines = asArray(await db.PosSaleLine.filter({ sale_id: duplicate.id }, { limit: 200 }));
      return { sale: duplicate, lines, duplicate: true };
    }

    const productIds = [...new Set(data.lines.map((line) => line.product_id))];
    const products = asArray(
      await db.Product.filter({ store_id: store.id, id: { $in: productIds } }, { limit: productIds.length }),
    );
    const productById = new Map(products.map((product) => [product.id, product]));
    const variantIds = [...new Set(data.lines.map((line) => line.variant_id).filter(Boolean))];
    const variants = variantIds.length
      ? asArray(
          await db.ProductVariant.filter(
            { store_id: store.id, id: { $in: variantIds } },
            { limit: variantIds.length },
          ),
        )
      : [];
    const variantById = new Map(variants.map((variant) => [variant.id, variant]));

    const lines = data.lines.map((line) => {
      const product = productById.get(line.product_id);
      if (!product) throw fail("أحد المنتجات لم يعد متاحاً في هذا المتجر", "PRODUCT_MISSING", 400);
      const variant = line.variant_id ? variantById.get(line.variant_id) : null;
      if (line.variant_id && (!variant || variant.product_id !== product.id)) {
        throw fail(`الخيار المحدد للمنتج «${product.name || ""}» لم يعد صالحاً`, "VARIANT_MISSING", 400);
      }
      const unitPrice =
        variant && variant.price_override !== undefined && variant.price_override !== null
          ? round(variant.price_override)
          : round(product.price);
      const qty = Math.max(1, round(line.qty));
      const lineDiscount = Math.min(round(line.discount), unitPrice * qty);
      return {
        product_id: product.id,
        variant_id: variant?.id || "",
        product_name: product.name || "",
        variant_label: variantLabel(variant),
        qty,
        unit_price: unitPrice,
        line_total: Math.max(0, unitPrice * qty - lineDiscount),
        cost_price: round(product.cost_price),
        discount: lineDiscount,
        stock_moved: false,
      };
    });

    const subtotal = round(lines.reduce((sum, line) => sum + line.line_total, 0));
    const discount = Math.min(round(data.discount), subtotal);
    const total = Math.max(0, subtotal - discount);

    const method = data.method;
    let paid = 0;
    let change = 0;
    if (method === "cash") {
      paid = round(data.paid);
      if (paid < total) throw fail("المبلغ المدفوع أقل من الإجمالي", "UNDERPAID", 400);
      change = paid - total;
    } else if (method === "card") {
      paid = total;
    }

    const stockItems = lines.map((line) => ({
      product_id: line.product_id,
      variant_id: line.variant_id,
      product_name: line.product_name,
      variant_label: line.variant_label,
      quantity: line.qty,
    }));

    if (!data.allow_oversell) {
      validateOrderStock({ items: stockItems, products, variants, storeId: store.id });
    }

    const receiptNo = await nextReceiptNo(db, store.id);
    const cashier = context.user.full_name || context.user.email || "";
    const sale = await db.PosSale.create({
      store_id: store.id,
      receipt_no: receiptNo,
      session_id: session.id,
      cashier_email: context.user.email || "",
      sold_at: nowIso(),
      subtotal,
      discount,
      total,
      paid,
      change,
      method,
      customer_phone: String(data.customer_phone || "").slice(0, 30),
      status: "completed",
      wallet_id: session.wallet_id || "",
      stock_location_id: session.stock_location_id || "",
      idempotency_key: data.idempotency_key,
      lines_count: lines.length,
      notes: data.notes || "",
    });

    const createdLines = await db.PosSaleLine.bulkCreate(
      lines.map((line) => ({ ...line, store_id: store.id, sale_id: sale.id })),
    ).catch(async (error) => {
      await db.PosSale.delete(sale.id).catch(() => null);
      throw error;
    });

    let stockMoved = false;
    try {
      const result = await deductOrderStock({
        db,
        order: { id: sale.id, store_id: store.id, order_number: receiptNo },
        items: stockItems,
        store,
        reason: `بيع نقطة البيع ${receiptNo}`,
        actorName: cashier,
        claimEntity: "PosSale",
        sourceEvent: "pos_sale",
      });
      stockMoved = result.applied === true;
    } catch (error) {
      if (error?.code === "INSUFFICIENT_STOCK" && data.allow_oversell) {
        await oversellDeduct({ db, storeId: store.id, sale, items: stockItems, actorName: cashier });
        stockMoved = true;
      } else {
        await db.PosSaleLine.deleteMany({ sale_id: sale.id }).catch(() => null);
        await db.PosSale.delete(sale.id).catch(() => null);
        throw error;
      }
    }

    if (stockMoved) {
      await db.PosSaleLine.updateMany({ sale_id: sale.id }, { $set: { stock_moved: true } }).catch(() => null);
    }

    try {
      await ensureSaleLedger(db, sale, data.notes || "");
    } catch (error) {
      // A sale without its income entry would hide money: surface it so the cashier retries.
      throw fail("تم حفظ البيع لكن تعذّر تسجيل القيد المالي، أعد المحاولة", "LEDGER_FAILED", 500);
    }

    return {
      sale: { ...sale, lines_count: lines.length },
      lines: asArray(createdLines).map((line) => ({ ...line, stock_moved: stockMoved })),
      duplicate: false,
    };
  });

export const posVoidSale = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ sale_id: z.string().min(1).max(64), reason: z.string().min(3).max(300) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
    requirePermission(access, "orders.write");

    const sale = await db.PosSale.get(data.sale_id).catch(() => null);
    if (!sale || sale.store_id !== store.id) throw fail("البيع غير موجود", "NOT_FOUND", 404);

    const reason = String(data.reason || "").trim();
    if (reason.length < 3) throw fail("سبب الإلغاء مطلوب", "REASON_REQUIRED", 400);
    if (sale.status !== "completed") return { ok: true, already: true, sale };

    const lines = asArray(await db.PosSaleLine.filter({ store_id: store.id, sale_id: sale.id }, { limit: 200 }));
    const actor = context.user.full_name || context.user.email || "";

    if (lines.length) {
      await restoreOrderStock({
        db,
        order: { id: sale.id, store_id: store.id, order_number: sale.receipt_no },
        items: lines.map((line) => ({
          product_id: line.product_id,
          variant_id: line.variant_id || "",
          product_name: line.product_name,
          variant_label: line.variant_label,
          quantity: round(line.qty),
        })),
        store,
        reason: `إلغاء بيع ${sale.receipt_no}: ${reason}`,
        actorName: actor,
        claimEntity: "PosSale",
        sourceEvent: "pos_void",
      });
    }

    const reversal = asArray(
      await db.LedgerEntry.filter(
        {
          store_id: store.id,
          reference: sale.receipt_no,
          source: "pos_sale",
          direction: "expense",
          category: "refund",
        },
        { limit: 1 },
      ).catch(() => []),
    )[0];
    if (!reversal) {
      await db.LedgerEntry.create({
        store_id: store.id,
        direction: "expense",
        category: "refund",
        title: `إلغاء بيع نقطة البيع ${sale.receipt_no}`,
        amount: round(sale.total),
        entry_date: today(),
        payment_method: ledgerMethod(sale.method),
        reference: sale.receipt_no,
        notes: reason,
        source: "pos_sale",
        settled: true,
        history: [`${nowIso()} — ${actor}: عكس قيد البيع بسبب الإلغاء`],
      });
    }

    const updated = await db.PosSale.update(sale.id, {
      status: "voided",
      void_reason: reason,
    });
    return { ok: true, already: false, sale: { ...sale, ...updated, status: "voided", void_reason: reason } };
  });

export const posCloseSession = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ session_id: z.string().min(1).max(64), cash_counted: z.number().min(0).max(1_000_000_000) }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
    requirePermission(access, "orders.write");

    const session = await db.PosSession.get(data.session_id).catch(() => null);
    if (!session || session.store_id !== store.id) throw fail("الجلسة غير موجودة", "NOT_FOUND", 404);
    if (session.status === "closed") return session;

    const sales = asArray(
      await db.PosSale.filter(
        { store_id: store.id, session_id: session.id, status: "completed" },
        { limit: 500 },
      ),
    );
    const cashExpected = cashExpectedOf(sales);
    const cashCounted = round(data.cash_counted);
    const difference = cashCounted - cashExpected;

    const updated = await db.PosSession.update(session.id, {
      status: "closed",
      closed_at: nowIso(),
      cash_expected: cashExpected,
      cash_counted: cashCounted,
      difference,
    });
    return {
      ...session,
      ...updated,
      status: "closed",
      cash_expected: cashExpected,
      cash_counted: cashCounted,
      difference,
      sales_count: sales.length,
    };
  });

export const barcodeLookup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ code: z.string().max(80) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
    requirePermission(access, "products.read");

    const storeId = access.store.id;
    const code = String(data.code || "").trim();
    if (!code) return { found: false, message: NO_PRODUCT, product: null, variant: null, variants: [] };

    let productId = "";
    let variantId = "";
    const alias = asArray(
      await db.BarcodeAlias.filter({ store_id: storeId, code }, { limit: 1 }).catch(() => []),
    )[0];
    if (alias) {
      productId = alias.product_id;
      variantId = alias.variant_id || "";
    }

    if (!productId) {
      const bySku = asArray(
        await db.Product.filter({ store_id: storeId, sku: code }, { limit: 1 }).catch(() => []),
      )[0];
      const byBarcode =
        bySku ||
        asArray(await db.Product.filter({ store_id: storeId, barcode: code }, { limit: 1 }).catch(() => []))[0];
      if (byBarcode) productId = byBarcode.id;
    }

    if (!productId && !variantId) {
      const variantHit = asArray(
        await db.ProductVariant.filter({ store_id: storeId, barcode: code }, { limit: 1 }).catch(() => []),
      )[0];
      if (variantHit) {
        productId = variantHit.product_id;
        variantId = variantHit.id;
      }
    }

    if (!productId) return { found: false, message: NO_PRODUCT, product: null, variant: null, variants: [] };

    const product = await db.Product.get(productId).catch(() => null);
    if (!product || product.store_id !== storeId) {
      return { found: false, message: NO_PRODUCT, product: null, variant: null, variants: [] };
    }

    const variants = await variantsFor(db, storeId, [product.id]);
    const variant = variantId ? variants.find((row) => row.id === variantId) || null : null;

    return {
      found: true,
      message: "",
      product: { ...leanProduct(product), variants: variants.map(leanVariant) },
      variant: variant ? leanVariant(variant) : null,
      variants: variants.map(leanVariant),
    };
  });