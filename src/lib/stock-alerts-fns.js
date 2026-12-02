import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeDzPhone } from "@/lib/phone";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// «أعلمني عند التوفر»: يسجّل طلب الزبون ليصله إشعار عند رجوع المخزون.
export const requestStockAlert = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      product_id: z.string().min(1).max(64),
      variant_id: z.string().max(64).optional().default(""),
      variant_label: z.string().max(80).optional().default(""),
      phone: z.string().min(8).max(20),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store || !store.is_published || store.is_suspended) throw new Error("المتجر غير متاح حالياً");
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const phone = normalizeDzPhone(data.phone) || data.phone.trim();
    const existing = asArray(
      await db.StockAlert.filter(
        { store_id: store.id, product_id: product.id, variant_id: data.variant_id || "", phone },
        { limit: 1 },
      ),
    )[0];
    if (existing) return { ok: true, already: true };

    await db.StockAlert.create({
      store_id: store.id,
      product_id: product.id,
      product_name: product.name,
      variant_id: data.variant_id || "",
      variant_label: data.variant_label || "",
      phone,
      notified: false,
    });
    return { ok: true, already: false };
  });