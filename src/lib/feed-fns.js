import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// حالة رابط الكتالوج: عدد المنتجات المؤهلة وحالة النشر.
export const getFeedStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    const db = base44.asServiceRole.entities;
    const products = asArray(
      await db.Product.filter({ store_id: access.store.id, is_active: true }, { limit: 500 }),
    ).filter((product) => Number(product.price) > 0);

    return {
      slug: access.store.slug,
      store_name: access.store.name || "",
      is_published: access.store.is_published !== false,
      products: products.length,
      in_stock: products.filter(
        (product) => product.track_inventory === false || Number(product.stock_quantity) > 0,
      ).length,
      updated_at: new Date().toISOString(),
    };
  });