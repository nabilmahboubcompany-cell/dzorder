import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPermission, requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { pushNotification } from "@/lib/ledger.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const money = (value) => Number(value) || 0;

async function storeAccess(context, permission) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { db: base44.asServiceRole.entities, store: access.store, access };
}

const leanSupplier = (supplier) => ({
  id: supplier.id,
  name: supplier.name || "",
  contact_name: supplier.contact_name || "",
  phone: supplier.phone || "",
  email: supplier.email || "",
  address: supplier.address || "",
  wilaya_code: supplier.wilaya_code || "",
  wilaya_name: supplier.wilaya_name || "",
  payment_terms: supplier.payment_terms || "cash",
  lead_time_days: round(supplier.lead_time_days),
  notes: supplier.notes || "",
  is_active: supplier.is_active !== false,
  orders_count: round(supplier.orders_count),
  total_purchased: money(supplier.total_purchased),
  last_order_at: supplier.last_order_at || "",
});

const leanOrder = (order) => ({
  id: order.id,
  po_number: order.po_number || "",
  supplier_id: order.supplier_id || "",
  supplier_name: order.supplier_name || "",
  status: order.status || "ordered",
  items_count: round(order.items_count),
  subtotal: money(order.subtotal),
  shipping_cost: money(order.shipping_cost),
  total: money(order.total),
  expected_date: order.expected_date || "",
  received_at: order.received_at || "",
  stock_applied: !!order.stock_applied,
  notes: order.notes || "",
  created_date: order.created_date,
  items: asArray(order.items).map((item) => ({
    product_id: item.product_id,
    product_name: item.product_name || "",
    quantity: round(item.quantity),
    unit_cost: money(item.unit_cost),
  })),
});

export const getSuppliersWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store, access } = await storeAccess(context, "inventory.read");
    const canSeeCost = hasPermission(access, "finance.read");

    const [supplierPage, orderPage, productPage] = await Promise.all([
      db.Supplier.filter({ store_id: store.id }, { sort: "name", limit: 200 }),
      db.PurchaseOrder.filter({ store_id: store.id }, { sort: "-created_date", limit: 100 }),
      db.Product.filter({ store_id: store.id }, { sort: "name", limit: 300 }),
    ]);

    const suppliers = asArray(supplierPage).map(leanSupplier);
    const orders = asArray(orderPage).map(leanOrder);
    const products = asArray(productPage).map((product) => ({
      id: product.id,
      name: product.name,
      stock_quantity: round(product.stock_quantity),
      cost_price: canSeeCost ? round(product.cost_price) : 0,
    }));

    const openOrders = orders.filter((order) => ["draft", "ordered"].includes(order.status));
    const receivedOrders = orders.filter((order) => order.status === "received");

    return {
      suppliers,
      orders,
      products,
      canSeeCost,
      canWrite: hasPermission(access, "inventory.write"),
      stats: {
        suppliers: suppliers.length,
        activeSuppliers: suppliers.filter((supplier) => supplier.is_active).length,
        openOrders: openOrders.length,
        openValue: openOrders.reduce((sum, order) => sum + order.total, 0),
        receivedValue: receivedOrders.reduce((sum, order) => sum + order.total, 0),
      },
    };
  });

const SupplierInput = z.object({
  id: z.string().max(64).optional().nullable(),
  name: z.string().min(2).max(120),
  contact_name: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().max(120).optional().nullable(),
  address: z.string().max(240).optional().nullable(),
  wilaya_code: z.string().max(10).optional().nullable(),
  wilaya_name: z.string().max(80).optional().nullable(),
  payment_terms: z.enum(["cash", "net_7", "net_15", "net_30", "net_60"]).optional(),
  lead_time_days: z.number().int().min(0).max(365).optional(),
  notes: z.string().max(600).optional().nullable(),
  is_active: z.boolean().optional(),
});

export const saveSupplier = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(SupplierInput)
  .handler(async ({ data, context }) => {
    const { db, store } = await storeAccess(context, "inventory.write");

    const payload = {
      store_id: store.id,
      name: data.name.trim(),
      contact_name: data.contact_name || "",
      phone: data.phone || "",
      email: data.email || "",
      address: data.address || "",
      wilaya_code: data.wilaya_code || "",
      wilaya_name: data.wilaya_name || "",
      payment_terms: data.payment_terms || "cash",
      lead_time_days: round(data.lead_time_days),
      notes: data.notes || "",
      is_active: data.is_active !== false,
    };

    if (data.id) {
      const existing = await db.Supplier.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("المورد غير موجود في متجرك");
      await db.Supplier.update(data.id, payload);
      return { id: data.id };
    }

    const created = await db.Supplier.create(payload);
    return { id: created.id };
  });

export const deleteSupplier = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeAccess(context, "inventory.write");
    const supplier = await db.Supplier.get(data.id).catch(() => null);
    if (!supplier || supplier.store_id !== store.id) throw new Error("المورد غير موجود في متجرك");
    await db.Supplier.delete(data.id);
    return { deleted: true };
  });

const OrderInput = z.object({
  id: z.string().max(64).optional().nullable(),
  supplier_id: z.string().min(1).max(64),
  expected_date: z.string().max(20).optional().nullable(),
  shipping_cost: z.number().min(0).max(10000000).optional(),
  notes: z.string().max(600).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(100000),
        unit_cost: z.number().min(0).max(10000000),
      }),
    )
    .min(1)
    .max(50),
});

const nextPoNumber = async (db, storeId) => {
  const count = await db.PurchaseOrder.count({ store_id: storeId });
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  return `PO-${stamp}-${String(count + 1).padStart(4, "0")}`;
};

export const savePurchaseOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(OrderInput)
  .handler(async ({ data, context }) => {
    const { db, store } = await storeAccess(context, "inventory.write");

    const supplier = await db.Supplier.get(data.supplier_id).catch(() => null);
    if (!supplier || supplier.store_id !== store.id) throw new Error("المورد غير موجود في متجرك");

    const ids = [...new Set(data.items.map((item) => item.product_id))];
    const productRows = asArray(await db.Product.filter({ store_id: store.id, id: { $in: ids } }, { limit: 100 }));
    const productMap = new Map(productRows.map((product) => [product.id, product]));

    const items = data.items.map((item) => {
      const product = productMap.get(item.product_id);
      if (!product) throw new Error("أحد المنتجات المختارة لم يعد موجوداً في متجرك");
      return {
        product_id: product.id,
        product_name: product.name,
        quantity: round(item.quantity),
        unit_cost: money(item.unit_cost),
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_cost, 0);
    const shipping = money(data.shipping_cost);
    const payload = {
      store_id: store.id,
      supplier_id: supplier.id,
      supplier_name: supplier.name,
      items,
      items_count: items.length,
      subtotal,
      shipping_cost: shipping,
      total: subtotal + shipping,
      expected_date: data.expected_date || "",
      notes: data.notes || "",
    };

    if (data.id) {
      const existing = await db.PurchaseOrder.get(data.id).catch(() => null);
      if (!existing || existing.store_id !== store.id) throw new Error("أمر الشراء غير موجود في متجرك");
      if (existing.stock_applied) throw new Error("لا يمكن تعديل أمر شراء تم استلامه");
      await db.PurchaseOrder.update(data.id, payload);
      return { id: data.id };
    }

    const created = await db.PurchaseOrder.create({
      ...payload,
      po_number: await nextPoNumber(db, store.id),
      status: "ordered",
      stock_applied: false,
      created_by_name: context.user.full_name || context.user.email || "",
    });
    return { id: created.id };
  });

export const receivePurchaseOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeAccess(context, "inventory.write");
    const order = await db.PurchaseOrder.get(data.id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("أمر الشراء غير موجود في متجرك");
    if (order.stock_applied) throw new Error("تم استلام هذا الأمر من قبل");
    if (order.status === "cancelled") throw new Error("هذا الأمر ملغى");

    const items = asArray(order.items);
    if (items.length === 0) throw new Error("أمر الشراء بلا بنود");

    const productRows = asArray(
      await db.Product.filter(
        { store_id: store.id, id: { $in: items.map((item) => item.product_id) } },
        { limit: 100 },
      ),
    );
    const productMap = new Map(productRows.map((product) => [product.id, product]));
    items.forEach((item) => {
      if (!productMap.get(item.product_id)) throw new Error(`المنتج «${item.product_name}» لم يعد موجوداً في المتجر`);
    });

    const actorName = context.user.full_name || context.user.email || "";
    const received = [];

    for (const item of items) {
      const product = productMap.get(item.product_id);
      const quantity = round(item.quantity);
      const before = round(product.stock_quantity);
      const after = before + quantity;

      await db.Product.updateMany({ id: product.id, stock_quantity: before }, { $set: { stock_quantity: after } });
      const check = await db.Product.get(product.id);
      if (round(check.stock_quantity) !== after) {
        throw new Error("تم تعديل مخزون أحد المنتجات في نفس الوقت. أعد المحاولة.");
      }

      const unitCost = money(item.unit_cost);
      if (unitCost > 0) {
        const oldCost = money(product.cost_price);
        const nextCost = after > 0 ? Math.round((oldCost * before + unitCost * quantity) / after) : unitCost;
        await db.Product.update(product.id, { cost_price: nextCost });
      }

      await db.InventoryMovement.create({
        store_id: store.id,
        product_id: product.id,
        variant_id: "",
        product_name: product.name,
        type: "in",
        quantity,
        stock_before: before,
        stock_after: after,
        reason: `استلام أمر الشراء ${order.po_number}`,
        source_event: "purchase_order",
        idempotency_key: `purchase-${order.id}-${product.id}`,
        created_by_name: actorName,
      });

      received.push({ product_name: product.name, quantity, stock_after: after });
    }

    const receivedAt = new Date().toISOString();
    await db.PurchaseOrder.update(order.id, { status: "received", received_at: receivedAt, stock_applied: true });

    if (order.supplier_id) {
      const supplier = await db.Supplier.get(order.supplier_id).catch(() => null);
      if (supplier && supplier.store_id === store.id) {
        await db.Supplier.update(supplier.id, {
          orders_count: round(supplier.orders_count) + 1,
          total_purchased: money(supplier.total_purchased) + money(order.total),
          last_order_at: receivedAt,
        });
      }
    }

    await pushNotification(db, {
      store_id: store.id,
      type: "stock",
      title: "تم استلام أمر شراء",
      message: `${order.po_number} — أُضيفت ${received.length} بنود إلى المخزون`,
      link: "/purchases",
    });

    return { received };
  });

export const deletePurchaseOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeAccess(context, "inventory.write");
    const order = await db.PurchaseOrder.get(data.id).catch(() => null);
    if (!order || order.store_id !== store.id) throw new Error("أمر الشراء غير موجود في متجرك");
    if (order.stock_applied) throw new Error("لا يمكن حذف أمر شراء تم استلامه");
    await db.PurchaseOrder.delete(data.id);
    return { deleted: true };
  });