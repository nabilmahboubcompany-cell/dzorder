import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { normalizeDzPhone } from "@/lib/phone";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const text = (value, max = 400) => String(value ?? "").trim().slice(0, max);

async function sellerStore(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "products.write");
  return { db: base44.asServiceRole.entities, store: access.store, user: context.user };
}

const publicShape = (row) => ({
  id: row.id,
  customer_name: row.customer_name || "زبون",
  question: row.question || "",
  answer: row.answer || "",
  created_date: row.created_date,
  answered_at: row.answered_at || "",
});

// سؤال زبون من صفحة المنتج — يبقى معلّقاً حتى يوافق التاجر.
export const submitProductQuestion = createServerFn({ method: "POST" })
  .validator(
    z.object({
      slug: z.string().min(1).max(120),
      product_id: z.string().min(1).max(64),
      customer_name: z.string().min(2).max(60),
      phone: z.string().min(8).max(20),
      question: z.string().min(5).max(400),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store || !store.is_published || store.is_suspended) throw new Error("المتجر غير متاح حالياً");
    const product = await db.Product.get(data.product_id).catch(() => null);
    if (!product || product.store_id !== store.id) throw new Error("المنتج غير موجود");

    const phone = normalizeDzPhone(data.phone) || data.phone.trim();
    const recent = asArray(
      await db.ProductQuestion.filter({ store_id: store.id, phone }, { sort: "-created_date", limit: 20 }),
    );
    if (recent.some((row) => Date.now() - new Date(row.created_date).getTime() < 60 * 60 * 1000)) {
      throw new Error("أرسلت سؤالاً قبل قليل، جرّب بعد قليل");
    }

    await db.ProductQuestion.create({
      store_id: store.id,
      product_id: product.id,
      product_name: product.name,
      customer_name: data.customer_name.trim(),
      phone,
      question: data.question.trim(),
      status: "pending",
    });

    await db.Notification.create({
      store_id: store.id,
      title: "سؤال جديد عن منتج",
      message: `${data.customer_name.trim()} سأل عن «${product.name}»`,
      type: "system",
      is_read: false,
      link: "/reviews",
    });

    return { ok: true };
  });

export const listProductQuestions = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(120), product_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    const store = asArray(await db.Store.filter({ slug: data.slug }, { limit: 1 }))[0];
    if (!store) return [];
    const rows = asArray(
      await db.ProductQuestion.filter(
        { store_id: store.id, product_id: data.product_id, status: "published" },
        { sort: "-created_date", limit: 30 },
      ),
    );
    return rows.map(publicShape);
  });

export const listStoreQuestions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await sellerStore(context);
    const rows = asArray(
      await db.ProductQuestion.filter({ store_id: store.id }, { sort: "-created_date", limit: 200 }),
    );
    return rows.map((row) => ({
      ...publicShape(row),
      product_id: row.product_id,
      product_name: row.product_name || "",
      phone: row.phone || "",
      status: row.status || "pending",
    }));
  });

export const answerProductQuestion = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), answer: z.string().min(1).max(600) }))
  .handler(async ({ data, context }) => {
    const { db, store, user } = await sellerStore(context);
    const row = await db.ProductQuestion.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("السؤال غير موجود");
    await db.ProductQuestion.update(data.id, {
      answer: data.answer.trim(),
      status: "published",
      answered_at: new Date().toISOString(),
      answered_by: user?.full_name || user?.email || "",
    });
    return { ok: true };
  });

export const setQuestionStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["pending", "published", "hidden"]) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await sellerStore(context);
    const row = await db.ProductQuestion.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("السؤال غير موجود");
    if (data.status === "published" && !text(row.answer)) throw new Error("أجب على السؤال قبل نشره");
    await db.ProductQuestion.update(data.id, { status: data.status });
    return { ok: true };
  });