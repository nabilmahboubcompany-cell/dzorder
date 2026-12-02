import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const variantLabel = (variant) => [variant?.size, variant?.color, variant?.weight].filter(Boolean).join(" / ");
const fail = (message, code, status = 400) => Object.assign(new Error(message), { status, code });

async function storeFor(base44, user, permission) {
  const access = await resolveStoreAccess(base44, user);
  if (!access.store) throw fail("لا يوجد متجر مرتبط بحسابك", "NO_STORE", 403);
  requirePermission(access, permission);
  return access.store;
}

const leanVariant = (variant) => ({
  id: variant.id,
  label: variantLabel(variant),
  barcode: variant.barcode || "",
  sku: variant.sku || "",
});

/** Aliases of the store, each resolved to its product and variant names. */
export const listBarcodeAliases = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ search: z.string().max(80).optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await storeFor(base44, context.user, "products.read");
    const search = String(data?.search || "").trim();

    let filter = { store_id: store.id };
    if (search) {
      const pattern = escapeRegex(search);
      const productHits = asArray(
        await db.Product.filter({ store_id: store.id, name: { $regex: pattern } }, { limit: 50 }).catch(() => []),
      ).map((product) => product.id);
      const conditions = [{ code: { $regex: pattern } }];
      if (productHits.length) conditions.push({ product_id: { $in: productHits } });
      filter = { store_id: store.id, $or: conditions };
    }

    const aliases = asArray(await db.BarcodeAlias.filter(filter, { sort: "-created_date", limit: 200 }));
    const productIds = [...new Set(aliases.map((row) => row.product_id).filter(Boolean))];
    const variantIds = [...new Set(aliases.map((row) => row.variant_id).filter(Boolean))];

    const products = productIds.length
      ? asArray(
          await db.Product.filter({ store_id: store.id, id: { $in: productIds } }, { limit: 200 }).catch(() => []),
        )
      : [];
    const variants = variantIds.length
      ? asArray(
          await db.ProductVariant.filter({ store_id: store.id, id: { $in: variantIds } }, { limit: 200 }).catch(
            () => [],
          ),
        )
      : [];

    const productMap = new Map(products.map((product) => [product.id, product]));
    const variantMap = new Map(variants.map((variant) => [variant.id, variant]));

    return aliases.map((alias) => ({
      id: alias.id,
      code: alias.code || "",
      note: alias.note || "",
      product_id: alias.product_id,
      product_name: productMap.get(alias.product_id)?.name || "",
      variant_id: alias.variant_id || "",
      variant_label: alias.variant_id ? variantLabel(variantMap.get(alias.variant_id)) : "",
    }));
  });

/** Products (with their variants) for the picker of the alias form. */
export const searchBarcodeProducts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ query: z.string().max(80).optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await storeFor(base44, context.user, "products.read");
    const query = String(data?.query || "").trim();

    const filter = { store_id: store.id };
    if (query) {
      const pattern = escapeRegex(query);
      filter.$or = [
        { name: { $regex: pattern } },
        { sku: { $regex: pattern } },
        { barcode: { $regex: pattern } },
      ];
    }

    const products = asArray(await db.Product.filter(filter, { sort: "name", limit: 20 }));
    const ids = products.map((product) => product.id);
    const variants = ids.length
      ? asArray(
          await db.ProductVariant.filter({ store_id: store.id, product_id: { $in: ids } }, { limit: 200 }).catch(
            () => [],
          ),
        )
      : [];

    return products.map((product) => ({
      id: product.id,
      name: product.name || "",
      barcode: product.barcode || "",
      sku: product.sku || "",
      variants: variants.filter((variant) => variant.product_id === product.id).map(leanVariant),
    }));
  });

export const saveBarcodeAlias = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      code: z.string().trim().min(1).max(80),
      product_id: z.string().min(1),
      variant_id: z.string().optional().nullable(),
      note: z.string().max(200).optional().nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await storeFor(base44, context.user, "products.write");
    const code = String(data.code || "").trim();
    if (!code) throw fail("أدخل كود الباركود", "EMPTY_CODE");

    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw fail("المنتج غير موجود في متجرك", "NO_PRODUCT", 404);

    let variant = null;
    if (data.variant_id) {
      variant = await db.ProductVariant.get(data.variant_id).catch(() => null);
      if (!variant || variant.store_id !== store.id || variant.product_id !== product.id) {
        throw fail("الخيار غير مرتبط بهذا المنتج", "BAD_VARIANT", 404);
      }
    }

    const existing = asArray(await db.BarcodeAlias.filter({ store_id: store.id, code }, { limit: 1 }))[0];
    if (existing) {
      const other = await db.Product.get(existing.product_id).catch(() => null);
      throw fail(`هذا الكود مرتبط مسبقاً بـ «${other?.name || "منتج آخر"}»`, "DUPLICATE_CODE", 409);
    }

    if (!variant && (product.barcode === code || product.sku === code)) {
      throw fail("هذا هو باركود المنتج الأساسي، لا حاجة لربطه", "OWN_CODE");
    }
    if (variant && (variant.barcode === code || variant.sku === code)) {
      throw fail("هذا هو باركود الخيار الأساسي، لا حاجة لربطه", "OWN_CODE");
    }

    const clash = asArray(await db.Product.filter({ store_id: store.id, barcode: code }, { limit: 1 }))[0];
    if (clash && clash.id !== product.id) {
      throw fail(`هذا الكود هو باركود «${clash.name}» في متجرك`, "CODE_TAKEN", 409);
    }

    return db.BarcodeAlias.create({
      store_id: store.id,
      code,
      product_id: product.id,
      variant_id: variant?.id || "",
      note: String(data.note || "").trim(),
    });
  });

export const deleteBarcodeAlias = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const store = await storeFor(base44, context.user, "products.write");

    const alias = await db.BarcodeAlias.get(data.id).catch(() => null);
    if (!alias || alias.store_id !== store.id) throw fail("الكود غير موجود", "NOT_FOUND", 404);

    await db.BarcodeAlias.delete(alias.id);
    return { ok: true, id: alias.id };
  });