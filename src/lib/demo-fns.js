import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { DEMO_TAG } from "@/lib/demo-content";
import { deleteDemoContentForStore, seedDemoContentForStore } from "@/lib/demo-seed.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { db: base44.asServiceRole.entities, store: access.store };
}

const isDemo = (product) => (product.tags || []).includes(DEMO_TAG);

export const getDemoState = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    const [products, landings, thankYou] = await Promise.all([
      db.Product.filter({ store_id: store.id }, { limit: 500 }),
      db.ProductLanding.filter({ store_id: store.id }, { limit: 500 }),
      db.StoreThankYou.filter({ store_id: store.id }, { limit: 1 }),
    ]);
    const demoProducts = asArray(products).filter(isDemo);
    const ids = new Set(demoProducts.map((item) => item.id));
    return {
      products: demoProducts.length,
      landings: asArray(landings).filter((item) => ids.has(item.product_id)).length,
      has_thank_you: asArray(thankYou).length > 0,
      template: store.template || "",
    };
  });

export const seedDemoContent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    return seedDemoContentForStore(db, store);
  });

export const deleteDemoContent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    return deleteDemoContentForStore(db, store);
  });