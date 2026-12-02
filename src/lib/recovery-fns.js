import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanFeature } from "@/lib/plan-entitlements.server";
import { enqueueAutomationMessages } from "@/lib/marketing.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "").slice(-9);

async function requireAccess(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "orders.read");
  const db = base44.asServiceRole.entities;
  await assertPlanFeature(db, access.store.id, "abandoned");
  return { db, store: access.store };
}

const lean = (row) => ({
  id: row.id,
  customer_name: row.customer_name || "",
  phone: row.phone || "",
  wilaya_code: row.wilaya_code || "",
  wilaya_name: row.wilaya_name || "",
  items_count: round(row.items_count),
  subtotal: round(row.subtotal),
  items: (row.items || []).map((item) => ({
    name: item.name || "",
    quantity: round(item.quantity),
    price: round(item.price),
  })),
  status: row.status || "open",
  reminder_sent_at: row.reminder_sent_at || "",
  last_activity: row.last_activity || row.updated_date || row.created_date,
});

// Public: the storefront captures a cart when the visitor gives a phone number
// and leaves without finishing the order.
export const captureAbandonedCart = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      customer_name: z.string().max(80).optional().nullable(),
      phone: z.string().min(8).max(20),
      wilaya_code: z.string().max(8).optional().nullable(),
      items: z
        .array(
          z.object({
            name: z.string().max(160),
            quantity: z.number().int().min(1).max(99),
            price: z.number().min(0).max(100000000),
          }),
        )
        .max(30),
      subtotal: z.number().min(0).max(100000000),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store || !store.is_published || store.is_suspended) return { saved: false };
    try { await assertPlanFeature(db, store.id, "abandoned"); } catch { return { saved: false }; }
    if (!data.items.length) return { saved: false };

    const phone = digits(data.phone);
    if (phone.length < 8) return { saved: false };

    const wilayaName = data.wilaya_code
      ? asArray(await db.Wilaya.filter({ code: data.wilaya_code }))[0]?.name_ar || ""
      : "";

    const itemsCount = data.items.reduce((sum, item) => sum + item.quantity, 0);
    const payload = {
      customer_name: data.customer_name || "",
      phone,
      wilaya_code: data.wilaya_code || "",
      wilaya_name: wilayaName,
      items: data.items,
      items_count: itemsCount,
      subtotal: round(data.subtotal),
      last_activity: new Date().toISOString(),
    };

    const existing = asArray(
      await db.AbandonedCart.filter({ store_id: store.id, phone }, { limit: 1 }),
    )[0];

    if (existing) {
      if (existing.status === "recovered") return { saved: false };
      await db.AbandonedCart.update(existing.id, { ...payload, status: "open" });
      return { saved: true };
    }

    const created = await db.AbandonedCart.create({ store_id: store.id, status: "open", ...payload });
    await enqueueAutomationMessages(db, {
      store_id: store.id,
      trigger: "cart_abandoned",
      order: {
        customer_name: created.customer_name || "",
        phone: created.phone || "",
        order_number: "",
        total: created.subtotal || 0,
      },
    });
    return { saved: true };
  });

export const listAbandonedCarts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await requireAccess(context);
    const rows = asArray(
      await db.AbandonedCart.filter({ store_id: store.id }, { sort: "-last_activity", limit: 200 }),
    );
    return rows.map(lean);
  });

export const updateAbandonedCart = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["open", "recovered", "lost"]).optional(),
      reminder_sent_at: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    const row = await db.AbandonedCart.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw Object.assign(new Error("السلة غير موجودة"), { status: 404 });
    const patch = {};
    if (data.status) patch.status = data.status;
    if (data.reminder_sent_at) patch.reminder_sent_at = data.reminder_sent_at;
    await db.AbandonedCart.update(row.id, patch);
    return { ok: true };
  });

export const deleteAbandonedCart = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await requireAccess(context);
    const row = await db.AbandonedCart.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw Object.assign(new Error("السلة غير موجودة"), { status: 404 });
    await db.AbandonedCart.delete(row.id);
    return { ok: true };
  });