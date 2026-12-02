import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const PAGES = ["products", "orders", "customers", "inventory", "delivery"];

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { db: base44.asServiceRole.entities, store: access.store };
}

const viewRow = (view) => ({
  id: view.id,
  page: view.page,
  name: view.name,
  params: view.params && typeof view.params === "object" ? view.params : {},
  is_default: view.is_default === true,
});

// طرق عرض محفوظة لكل مستخدم: تُخزَّن على الخادم فتبقى بين الأجهزة.
export const listSavedViews = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ page: z.enum(PAGES) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const rows = asArray(
      await db.SavedView.filter({ store_id: store.id, page: data.page, created_by_id: context.user.id }, { sort: "-created_date", limit: 50 }),
    );
    return { views: rows.map(viewRow) };
  });

export const saveSavedView = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      page: z.enum(PAGES),
      name: z.string().min(1).max(40),
      params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional().default({}),
      is_default: z.boolean().optional().default(false),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    if (data.is_default) {
      const current = asArray(
        await db.SavedView.filter({ store_id: store.id, page: data.page, created_by_id: context.user.id }, { limit: 50 }),
      );
      for (const view of current.filter((row) => row.is_default)) {
        await db.SavedView.update(view.id, { is_default: false });
      }
    }
    const saved = await db.SavedView.create({
      store_id: store.id,
      user_id: context.user.id,
      page: data.page,
      name: data.name.trim(),
      params: data.params || {},
      is_default: data.is_default === true,
    });
    return { view: viewRow(saved) };
  });

export const deleteSavedView = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ view_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const view = await db.SavedView.get(data.view_id).catch(() => null);
    if (!view || view.store_id !== store.id || view.created_by_id !== context.user.id) {
      throw Object.assign(new Error("العرض غير موجود"), { status: 404 });
    }
    await db.SavedView.delete(view.id);
    return { ok: true };
  });