import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const money = (value) => Math.round(Number(value) || 0);

const variantLabel = (variant) =>
  [variant?.size, variant?.color, variant?.weight].filter(Boolean).join(" / ") || "افتراضي";

const lineKey = (productId, variantId) => `${productId}:${variantId || "base"}`;

const leanSession = (session) => {
  const lines = asArray(session.lines);
  const counted = lines.filter((line) => line.counted !== undefined && line.counted !== null);
  const diffs = counted.filter((line) => round(line.difference) !== 0);
  return {
    id: session.id,
    reference: session.reference,
    status: session.status || "draft",
    note: session.note || "",
    started_by_name: session.started_by_name || "",
    completed_by_name: session.completed_by_name || "",
    completed_at: session.completed_at || "",
    created_date: session.created_date,
    lines_total: lines.length,
    counted_total: counted.length,
    diff_total: diffs.length,
    diff_units: diffs.reduce((sum, line) => sum + round(line.difference), 0),
  };
};

async function loadSession(db, storeId, id) {
  const session = await db.StockCount.get(id).catch(() => null);
  if (!session || session.store_id !== storeId) throw new Error("جلسة الجرد غير موجودة في متجرك");
  return session;
}

export const listStockCounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return null;
    requirePermission(access, "inventory.read");
    const rows = asArray(await db.StockCount.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 }));
    return { sessions: rows.map(leanSession) };
  });

export const createStockCount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ note: z.string().max(200).optional().nullable() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");

    const open = asArray(await db.StockCount.filter({ store_id: store.id, status: "draft" }, { limit: 1 }));
    if (open.length) throw new Error(`لديك جلسة جرد مفتوحة: ${open[0].reference}`);

    const [productPage, variantPage] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { limit: 400 }),
      db.ProductVariant.filter({ store_id: store.id }, { limit: 500 }),
    ]);
    const variants = asArray(variantPage);

    const lines = [];
    for (const product of asArray(productPage)) {
      if (product.track_inventory === false) continue;
      const cost = money(product.cost_price);
      const productVariants = variants.filter((variant) => variant.product_id === product.id);
      if (productVariants.length) {
        for (const variant of productVariants) {
          lines.push({
            product_id: product.id,
            variant_id: variant.id,
            product_name: product.name,
            label: variantLabel(variant),
            sku: variant.sku || product.sku || "",
            expected: round(variant.stock_quantity),
            difference: 0,
            unit_cost: cost,
          });
        }
      } else {
        lines.push({
          product_id: product.id,
          variant_id: "",
          product_name: product.name,
          label: "",
          sku: product.sku || "",
          expected: round(product.stock_quantity),
          difference: 0,
          unit_cost: cost,
        });
      }
    }

    if (!lines.length) throw new Error("لا توجد أصناف متتبعة للجرد");
    if (lines.length > 600) throw new Error("عدد الأصناف أكبر من حد جلسة الجرد الواحدة (600 صنف)");

    const stamp = new Date();
    const reference = `جرد-${stamp.toISOString().slice(0, 10)}-${stamp.toTimeString().slice(0, 5).replace(":", "")}`;
    const created = await db.StockCount.create({
      store_id: store.id,
      reference,
      status: "draft",
      note: (data?.note || "").trim(),
      started_by_name: context.user.full_name || context.user.email || "",
      lines,
    });

    return { id: created.id, reference, lines: lines.length };
  });

export const getStockCount = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.read");
    const session = await loadSession(db, store.id, data.id);
    return { ...leanSession(session), lines: asArray(session.lines) };
  });

export const saveStockCount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      counts: z
        .array(
          z.object({
            product_id: z.string().min(1).max(64),
            variant_id: z.string().max(64).optional().nullable(),
            counted: z.number().int().min(0).max(1000000).nullable(),
          }),
        )
        .max(600),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");

    const session = await loadSession(db, store.id, data.id);
    if (session.status !== "draft") throw new Error("هذه الجلسة مغلقة ولا يمكن تعديلها");

    const incoming = new Map(
      data.counts.map((row) => [lineKey(row.product_id, row.variant_id), row.counted === null ? null : round(row.counted)]),
    );

    const lines = asArray(session.lines).map((line) => {
      const key = lineKey(line.product_id, line.variant_id);
      if (!incoming.has(key)) return line;
      const counted = incoming.get(key);
      if (counted === null) {
        const { counted: _previous, ...rest } = line;
        return { ...rest, difference: 0 };
      }
      return { ...line, counted, difference: counted - round(line.expected) };
    });

    await db.StockCount.update(session.id, { lines });
    const countedRows = lines.filter((line) => line.counted !== null && line.counted !== undefined);
    return {
      counted: countedRows.length,
      differences: countedRows.filter((line) => round(line.difference) !== 0).length,
    };
  });

// التسوية الجماعية: تطبيق فروق الجرد على الأرصدة وتسجيل حركة لكل فرق.
export const applyStockCount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "inventory.write");

    const session = await loadSession(db, store.id, data.id);
    if (session.status !== "draft") throw new Error("تم إغلاق هذه الجلسة مسبقاً");

    const actorName = context.user.full_name || context.user.email || "";
    const lines = asArray(session.lines);
    const touchedProducts = new Set();
    const movements = [];
    let adjusted = 0;
    let conflicts = 0;

    for (const line of lines) {
      if (line.counted === null || line.counted === undefined) continue;
      const entity = line.variant_id ? "ProductVariant" : "Product";
      const current = await db[entity].get(line.variant_id || line.product_id).catch(() => null);
      if (!current) continue;
      const before = round(current.stock_quantity);
      const counted = round(line.counted);
      const difference = counted - before;
      line.expected = before;
      line.difference = difference;
      if (!difference) continue;

      const result = await db[entity].updateMany(
        { id: current.id, stock_quantity: before },
        { $set: { stock_quantity: counted } },
      );
      if (round(result?.updated) !== 1) {
        conflicts += 1;
        continue;
      }

      adjusted += 1;
      touchedProducts.add(line.product_id);
      movements.push({
        store_id: store.id,
        product_id: line.product_id,
        variant_id: line.variant_id || "",
        product_name: line.product_name || "",
        variant_label: line.label || "",
        type: "adjustment",
        quantity: Math.abs(difference),
        stock_before: before,
        stock_after: counted,
        reason: `تسوية جرد ${session.reference} (${difference > 0 ? "+" : ""}${difference})`,
        source_event: "stock_count",
        created_by_name: actorName,
      });
    }

    if (movements.length) await db.InventoryMovement.bulkCreate(movements);

    for (const productId of touchedProducts) {
      const rows = asArray(await db.ProductVariant.filter({ product_id: productId }));
      if (!rows.length) continue;
      const total = rows.reduce((sum, item) => sum + round(item.stock_quantity), 0);
      await db.Product.update(productId, { stock_quantity: total });
    }

    await db.StockCount.update(session.id, {
      lines,
      status: "completed",
      completed_by_name: actorName,
      completed_at: new Date().toISOString(),
    });

    return { adjusted, conflicts, reference: session.reference };
  });