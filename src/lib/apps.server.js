import { validateWebhookUrl } from "@/lib/webhook-retry.js";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const clip = (value, max) => String(value ?? "").trim().slice(0, max);

const fetchJson = async (url, headers = {}) => {
  const safe = validateWebhookUrl(url);
  if (!safe) throw new Error("الرابط غير صالح: يجب أن يكون HTTPS وعنواناً عاماً");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(safe, { headers: { accept: "application/json", ...headers }, signal: controller.signal });
    if (!response.ok) throw new Error(`رفض الخادم الطلب (HTTP ${response.status})`);
    return await response.json();
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("انتهت مهلة الاتصال بالمتجر (12 ثانية)");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const listFrom = (payload) => {
  if (Array.isArray(payload)) return payload;
  for (const key of ["products", "data", "items", "results"]) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (Array.isArray(payload?.data?.products)) return payload.data.products;
  return [];
};

const normalize = (item) => {
  const variant = Array.isArray(item?.variants) ? item.variants[0] : null;
  const price = Number(
    item.price ?? item.sale_price ?? item.regular_price ?? variant?.price ?? item?.pricing?.price ?? 0,
  );
  const stock = Number(
    item.stock_quantity ?? item.quantity ?? variant?.inventory_quantity ?? item?.stock ?? item?.inventory ?? 0,
  );
  return {
    name: clip(item.name || item.title || variant?.title, 120),
    price: Math.max(0, Math.round(price)),
    sku: clip(item.sku || variant?.sku, 60),
    stock_quantity: Math.max(0, Math.round(stock)),
    short_description: clip(String(item.short_description || item.description || item.body_html || "").replace(/<[^>]+>/g, " "), 300),
  };
};

async function fetchProducts({ appKey, config = {} }) {
  const base = String(config.api_url || "").trim();
  if (!base) throw new Error("أضف رابط المتجر أو رابط الكتالوج أولاً");

  let url = base;
  let headers = {};
  if (appKey === "shopify") {
    url = /products\.json/i.test(base) ? base : `${base.replace(/\/+$/, "")}/products.json?limit=250`;
    if (config.api_key) headers["x-shopify-access-token"] = String(config.api_key);
  } else if (appKey === "woocommerce") {
    const root = base.replace(/\/+$/, "");
    const apiRoot = /\/wp-json/i.test(root) ? `${root}/wc/v3` : `${root}/wp-json/wc/v3`;
    const params = new URLSearchParams({ per_page: "100" });
    if (config.api_key) params.set("consumer_key", String(config.api_key));
    if (config.api_secret) params.set("consumer_secret", String(config.api_secret));
    url = `${apiRoot}/products?${params.toString()}`;
  } else if (appKey === "youcan") {
    url = /\/products/i.test(base) ? base : `${base.replace(/\/+$/, "")}/products?limit=100`;
    if (config.api_key) headers.authorization = `Bearer ${config.api_key}`;
  }

  const payload = await fetchJson(url, headers);
  const rows = listFrom(payload).map(normalize).filter((row) => row.name.length >= 2 && row.price > 0);
  if (!rows.length) throw new Error("لم يُعثر على منتجات في الرد — تحقق من الرابط والصلاحيات");
  return rows;
}

const slugify = (name, suffix) => {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "product"}-${suffix}`;
};

/** Pull the provider catalogue and upsert it into this store's products. */
export async function syncAppProducts({ db, store, connection }) {
  const rows = await fetchProducts({ appKey: connection.app_key, config: connection.config || {} });
  const existing = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 }));
  const bySku = new Map();
  const byName = new Map();
  existing.forEach((product) => {
    if (product.sku) bySku.set(String(product.sku).trim().toLowerCase(), product);
    byName.set(String(product.name).trim().toLowerCase(), product);
  });

  const toCreate = [];
  const toUpdate = [];
  const seen = new Set();
  rows.forEach((row, index) => {
    const nameKey = row.name.toLowerCase();
    if (seen.has(nameKey)) return;
    seen.add(nameKey);
    const match = (row.sku && bySku.get(row.sku.toLowerCase())) || byName.get(nameKey);
    if (match) {
      toUpdate.push({
        id: match.id,
        price: row.price,
        stock_quantity: row.stock_quantity,
        sku: row.sku || match.sku || "",
      });
      return;
    }
    toCreate.push({
      store_id: store.id,
      name: row.name,
      price: row.price,
      sku: row.sku,
      stock_quantity: row.stock_quantity,
      short_description: row.short_description,
      slug: slugify(row.name, index + 1),
      is_active: true,
    });
  });

  let created = 0;
  for (let index = 0; index < toCreate.length; index += 40) {
    const chunk = toCreate.slice(index, index + 40);
    try {
      const result = await db.Product.bulkCreate(chunk);
      created += asArray(result).length;
    } catch {
      for (const item of chunk) {
        try {
          await db.Product.create(item);
          created += 1;
        } catch {
          // A single bad row must not abort the rest of the catalogue.
        }
      }
    }
  }

  let updated = 0;
  if (toUpdate.length) {
    try {
      await db.Product.bulkUpdate(toUpdate);
      updated = toUpdate.length;
    } catch {
      for (const item of toUpdate) {
        const { id, ...patch } = item;
        try {
          await db.Product.update(id, patch);
          updated += 1;
        } catch {
          // Keep going: the next sync retries the same row.
        }
      }
    }
  }

  return { fetched: rows.length, created, updated, total: round(created + updated) };
}