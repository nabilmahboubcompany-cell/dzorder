import { slugify } from "@/lib/constants";
import { DEMO_TAG, demoCatalog, demoLanding, demoThankYou } from "@/lib/demo-content";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const isDemo = (product) => (product.tags || []).includes(DEMO_TAG);

async function uniqueSlug(db, storeId, base) {
  const root = slugify(base) || `demo-${Math.random().toString(36).slice(2, 6)}`;
  let slug = root;
  for (let attempt = 1; attempt < 20; attempt += 1) {
    const clash = asArray(await db.Product.filter({ store_id: storeId, slug }, { limit: 1 }));
    if (!clash.length) return slug;
    slug = `${root}-${attempt + 1}`.slice(0, 60);
  }
  return `${root}-${Date.now().toString(36)}`.slice(0, 60);
}

/** ينسخ المحتوى التجريبي لمتجر جديد: منتجات، صفحة هبوط، وإعداد صفحة الشكر. */
export async function seedDemoContentForStore(db, store) {
  const existing = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 })).filter(isDemo);
  if (existing.length) return { skipped: true, products: existing.length };

  const catalog = demoCatalog(store.template);
  const created = [];
  for (const item of catalog.products) {
    const record = await db.Product.create({
      store_id: store.id,
      name: item.name,
      slug: await uniqueSlug(db, store.id, item.name),
      short_description: item.short_description,
      description: item.description,
      images: item.images,
      features: item.features,
      price: item.price,
      compare_at_price: item.compare_at_price || 0,
      is_featured: item.is_featured,
      tags: [DEMO_TAG],
      publish_status: "published",
      is_active: true,
      track_inventory: true,
      stock_quantity: 40,
    });
    created.push(record);
  }

  const first = created[0];
  if (first) {
    const copy = demoLanding(store.name, catalog);
    await db.ProductLanding.create({
      store_id: store.id,
      product_id: first.id,
      product_name: first.name,
      is_default: true,
      slug: `${slugify(first.name) || "demo"}-demo`.slice(0, 60),
      ...copy,
      publish_status: "published",
      is_published: true,
    });
  }

  const thankYou = asArray(await db.StoreThankYou.filter({ store_id: store.id }, { limit: 1 }));
  if (!thankYou.length) {
    await db.StoreThankYou.create({ store_id: store.id, ...demoThankYou(store.name) });
  }

  return { skipped: false, products: created.length, landing: Boolean(first) };
}

/** يحذف المحتوى التجريبي فقط، ويترك بيانات التاجر الحقيقية كما هي. */
export async function deleteDemoContentForStore(db, store) {
  const products = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 })).filter(isDemo);
  const ids = products.map((item) => item.id);

  let landings = 0;
  if (ids.length) {
    const rows = asArray(await db.ProductLanding.filter({ store_id: store.id }, { limit: 500 }));
    const targets = rows.filter((row) => ids.includes(row.product_id));
    if (targets.length) await db.ProductLanding.deleteMany({ id: { $in: targets.map((row) => row.id) } });
    landings = targets.length;
    await db.Product.deleteMany({ id: { $in: ids } });
  }

  return { products: ids.length, landings };
}