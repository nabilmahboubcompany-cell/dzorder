import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { assertPlanCapacity, assertPlanFeature } from "@/lib/plan-entitlements.server";
import { parseCsv } from "@/lib/csv";
import { validateWebhookUrl } from "@/lib/webhook-retry.js";
import { logIntegration } from "@/lib/integration-log.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const MAX_ROWS = 500;
const MAX_PRICE = 50_000_000;

const slugify = (name, index) => {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base ? `${base}-${index}` : `product-${Date.now().toString(36)}-${index}`;
};

async function requireImport(context, permission) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, permission);
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const text = (value, max) => String(value ?? "").trim().slice(0, max);

function validateProductRow(row) {
  const errors = [];
  const name = text(row.name, 120);
  const price = Number(row.price);
  const cost = row.cost_price === "" || row.cost_price === undefined ? 0 : Number(row.cost_price);
  const stock = row.stock_quantity === "" || row.stock_quantity === undefined ? 0 : Number(row.stock_quantity);
  if (name.length < 2) errors.push("اسم المنتج مطلوب (حرفان على الأقل)");
  if (!Number.isFinite(price) || price <= 0 || price > MAX_PRICE) errors.push("سعر غير صالح");
  if (!Number.isFinite(cost) || cost < 0 || cost > MAX_PRICE) errors.push("تكلفة غير صالحة");
  if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock) || stock > 1_000_000) errors.push("كمية غير صالحة");
  return {
    errors,
    value: {
      name,
      sku: text(row.sku, 60),
      price: Math.round(price),
      cost_price: Math.round(cost),
      stock_quantity: stock,
      category_name: text(row.category_name, 80),
      short_description: text(row.short_description, 300),
      is_active: true,
    },
  };
}

const normalizePhone = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("00213")) return `0${digits.slice(5)}`;
  if (digits.startsWith("213")) return `0${digits.slice(3)}`;
  if (digits.startsWith("0")) return digits;
  return digits.length === 9 ? `0${digits}` : digits;
};

function validateCustomerRow(row) {
  const errors = [];
  const fullName = text(row.full_name, 80);
  const phone = normalizePhone(row.phone);
  if (fullName.length < 2) errors.push("الاسم الكامل مطلوب");
  if (!/^0[567]\d{8}$/.test(phone)) errors.push("رقم هاتف جزائري غير صالح");
  return {
    errors,
    value: {
      full_name: fullName,
      phone,
      wilaya_name: text(row.wilaya_name, 80),
      municipality: text(row.municipality, 80),
      address: text(row.address, 300),
      notes: text(row.notes, 300),
    },
  };
}

async function ensureCategories(db, storeId, names, cache) {
  const missing = [...new Set(names.map((name) => name.trim()).filter(Boolean))].filter(
    (name) => !cache.has(name.toLowerCase()),
  );
  if (missing.length) {
    const created = await db.ProductCategory.bulkCreate(
      missing.map((name, index) => ({ store_id: storeId, name, sort_order: index })),
    );
    asArray(created).forEach((category) => cache.set(category.name.toLowerCase(), category));
  }
  return cache;
}

async function logJob(db, { store, user, type, fileName, total, success, skipped, failed, errors }) {
  return db.ImportJob.create({
    store_id: store.id,
    file_name: text(fileName, 160) || "ملف بدون اسم",
    import_type: type,
    total_rows: total,
    success_count: success,
    skipped_count: skipped,
    failed_count: failed,
    status: failed === 0 ? "completed" : success + skipped > 0 ? "partial" : "failed",
    errors: errors.slice(0, 50),
    created_by_name: user.full_name || "",
    created_by_email: user.email || "",
  });
}

export const importProducts = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rows: z.array(z.any()).min(1).max(MAX_ROWS),
      file_name: z.string().max(160).optional(),
      update_existing: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireImport(context, "products.write");
    await assertPlanFeature(db, store.id, "imports");
    await assertPlanFeature(db, store.id, "products");
    const updateExisting = !!data.update_existing;
    const errors = [];
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;

    const existing = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 }));
    const bySku = new Map();
    const byName = new Map();
    const usedSlugs = new Set();
    existing.forEach((product) => {
      if (product.sku) bySku.set(String(product.sku).trim().toLowerCase(), product);
      byName.set(String(product.name).trim().toLowerCase(), product);
      if (product.slug) usedSlugs.add(product.slug);
    });

    const categoryCache = new Map(
      asArray(await db.ProductCategory.filter({ store_id: store.id }, { limit: 100 })).map((category) => [
        String(category.name).toLowerCase(),
        category,
      ]),
    );

    const seenSku = new Set();
    const seenName = new Set();
    const toCreate = [];
    const toUpdate = [];
    const categoryNames = [];

    data.rows.forEach((row, index) => {
      const line = index + 2; // header is line 1
      const { errors: rowErrors, value } = validateProductRow(row && typeof row === "object" ? row : {});
      if (rowErrors.length) {
        failed += 1;
        errors.push(`الصف ${line}: ${rowErrors.join("، ")}`);
        return;
      }
      if (seenName.has(value.name.toLowerCase())) {
        failed += 1;
        errors.push(`الصف ${line}: اسم المنتج مكرر داخل الملف`);
        return;
      }
      seenName.add(value.name.toLowerCase());
      if (value.sku) {
        const skuKey = value.sku.toLowerCase();
        if (seenSku.has(skuKey)) {
          failed += 1;
          errors.push(`الصف ${line}: رمز SKU مكرر داخل الملف`);
          return;
        }
        seenSku.add(skuKey);
      }

      const match = (value.sku && bySku.get(value.sku.toLowerCase())) || byName.get(value.name.toLowerCase());
      if (match) {
        if (!updateExisting) {
          skipped += 1;
          errors.push(`الصف ${line}: المنتج «${value.name}» موجود مسبقاً وتم تجاوزه`);
          return;
        }
        toUpdate.push({
          id: match.id,
          name: value.name,
          price: value.price,
          cost_price: value.cost_price,
          stock_quantity: value.stock_quantity,
          short_description: value.short_description || match.short_description || "",
          category_name: value.category_name || match.category_name || "",
        });
        if (value.category_name) categoryNames.push(value.category_name);
        return;
      }

      let slug = slugify(value.name, line);
      let attempt = 1;
      while (usedSlugs.has(slug)) {
        slug = `${slugify(value.name, line)}-${attempt}`;
        attempt += 1;
      }
      usedSlugs.add(slug);
      toCreate.push({ ...value, slug });
      if (value.category_name) categoryNames.push(value.category_name);
    });

    if (toCreate.length) {
      await assertPlanCapacity(db, store.id, {
        featureKey: "products", entityName: "Product", limitKey: "max_products", label: "منتج", additional: toCreate.length,
      });
    }

    const categories = await ensureCategories(db, store.id, categoryNames, categoryCache);
    const withCategories = (item) => {
      if (!item.category_name) return item;
      const category = categories.get(item.category_name.toLowerCase());
      return { ...item, category_id: category?.id || "", category_name: category?.name || item.category_name };
    };

    const createdRows = [];
    for (let index = 0; index < toCreate.length; index += 40) {
      const chunk = toCreate.slice(index, index + 40).map(withCategories);
      try {
        const result = await db.Product.bulkCreate(chunk);
        createdRows.push(...asArray(result));
      } catch {
        for (const item of chunk) {
          try {
            createdRows.push(await db.Product.create(item));
          } catch (error) {
            failed += 1;
            errors.push(`تعذّر إنشاء «${item.name}»: ${String(error?.message || error).slice(0, 80)}`);
          }
        }
      }
    }
    created = createdRows.length;

    for (let index = 0; index < toUpdate.length; index += 40) {
      const chunk = toUpdate.slice(index, index + 40);
      try {
        await db.Product.bulkUpdate(chunk.map((item) => withCategories(item)));
        updated += chunk.length;
      } catch {
        for (const item of chunk) {
          try {
            const { id, ...patch } = withCategories(item);
            await db.Product.update(id, patch);
            updated += 1;
          } catch (error) {
            failed += 1;
            errors.push(`تعذّر تحديث «${item.name}»: ${String(error?.message || error).slice(0, 80)}`);
          }
        }
      }
    }

    const success = created + updated;
    const job = await logJob(db, {
      store,
      user: context.user,
      type: "products",
      fileName: data.file_name || "products.csv",
      total: data.rows.length,
      success,
      skipped,
      failed,
      errors,
    });

    return {
      job_id: job.id,
      total: data.rows.length,
      success,
      created,
      updated,
      skipped,
      failed,
      categories_created: [...categories.values()].length,
      errors: errors.slice(0, 50),
    };
  });

export const importCustomers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rows: z.array(z.any()).min(1).max(MAX_ROWS),
      file_name: z.string().max(160).optional(),
      update_existing: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireImport(context, "customers.write");
    await assertPlanFeature(db, store.id, "imports");
    const updateExisting = !!data.update_existing;
    const errors = [];
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;

    const existing = asArray(await db.Customer.filter({ store_id: store.id }, { limit: 400 }));
    const byPhone = new Map(existing.map((customer) => [normalizePhone(customer.phone), customer]));
    const seen = new Set();
    const toCreate = [];
    const toUpdate = [];

    data.rows.forEach((row, index) => {
      const line = index + 2;
      const { errors: rowErrors, value } = validateCustomerRow(row && typeof row === "object" ? row : {});
      if (rowErrors.length) {
        failed += 1;
        errors.push(`الصف ${line}: ${rowErrors.join("، ")}`);
        return;
      }
      if (seen.has(value.phone)) {
        failed += 1;
        errors.push(`الصف ${line}: رقم الهاتف مكرر داخل الملف`);
        return;
      }
      seen.add(value.phone);

      const match = byPhone.get(value.phone);
      if (match) {
        if (!updateExisting) {
          skipped += 1;
          errors.push(`الصف ${line}: الزبون ${value.phone} موجود مسبقاً وتم تجاوزه`);
          return;
        }
        toUpdate.push({
          id: match.id,
          full_name: value.full_name,
          wilaya_name: value.wilaya_name || match.wilaya_name || "",
          municipality: value.municipality || match.municipality || "",
          address: value.address || match.address || "",
          notes: value.notes || match.notes || "",
        });
        return;
      }
      toCreate.push({ ...value, tags: ["استيراد"] });
    });

    for (let index = 0; index < toCreate.length; index += 40) {
      const chunk = toCreate.slice(index, index + 40).map((item) => ({ ...item, store_id: store.id }));
      try {
        const result = await db.Customer.bulkCreate(chunk);
        created += asArray(result).length;
      } catch {
        for (const item of chunk) {
          try {
            await db.Customer.create(item);
            created += 1;
          } catch (error) {
            failed += 1;
            errors.push(`تعذّر إنشاء «${item.full_name}»: ${String(error?.message || error).slice(0, 80)}`);
          }
        }
      }
    }

    for (let index = 0; index < toUpdate.length; index += 40) {
      const chunk = toUpdate.slice(index, index + 40);
      try {
        await db.Customer.bulkUpdate(chunk);
        updated += chunk.length;
      } catch {
        for (const item of chunk) {
          try {
            const { id, ...patch } = item;
            await db.Customer.update(id, patch);
            updated += 1;
          } catch (error) {
            failed += 1;
            errors.push(`تعذّر تحديث «${item.full_name}»: ${String(error?.message || error).slice(0, 80)}`);
          }
        }
      }
    }

    const success = created + updated;
    const job = await logJob(db, {
      store,
      user: context.user,
      type: "customers",
      fileName: data.file_name || "customers.csv",
      total: data.rows.length,
      success,
      skipped,
      failed,
      errors,
    });

    return {
      job_id: job.id,
      total: data.rows.length,
      success,
      created,
      updated,
      skipped,
      failed,
      errors: errors.slice(0, 50),
    };
  });

export const listImportJobs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
    const rows = asArray(
      await base44.asServiceRole.entities.ImportJob.filter(
        { store_id: access.store.id },
        { sort: "-created_date", limit: 100 },
      ),
    );
    return rows.map((row) => ({
      id: row.id,
      file_name: row.file_name || "",
      import_type: row.import_type || "products",
      total_rows: row.total_rows || 0,
      success_count: row.success_count || 0,
      skipped_count: row.skipped_count || 0,
      failed_count: row.failed_count || 0,
      status: row.status || "completed",
      created_by_name: row.created_by_name || row.created_by_email || "",
      created_date: row.created_date,
    }));
  });

// Pull a CSV or JSON export from another platform so the same mapping and
// preview flow works without downloading the file first.
export const fetchImportSource = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      platform: z.enum(["shopify", "woocommerce", "youcan", "custom"]).optional(),
      url: z.string().min(8).max(500),
    }),
  )
  .handler(async ({ data, context }) => {
    const { base44, store } = await requireImport(context, "imports.write");
    const db = base44.asServiceRole.entities;
    await assertPlanFeature(db, store.id, "imports");
    const safe = validateWebhookUrl(data.url);
    if (!safe) throw new Error("الرابط يجب أن يكون HTTPS وعنواناً عاماً");

    const started = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let text;
      let contentType = "";
      try {
        const response = await fetch(safe, { headers: { accept: "text/csv, application/json" }, signal: controller.signal });
        if (!response.ok) throw new Error(`رفض الخادم الطلب (HTTP ${response.status})`);
        contentType = response.headers.get("content-type") || "";
        text = await response.text();
      } finally {
        clearTimeout(timeout);
      }

      let headers = [];
      let rows = [];
      if (contentType.includes("json") || /^\s*[[{]/.test(text)) {
        const payload = JSON.parse(text);
        const list = Array.isArray(payload) ? payload : payload?.data || payload?.items || payload?.orders || payload?.products || [];
        if (!Array.isArray(list) || !list.length) throw new Error("الرد لا يحتوي على قائمة صفوف قابلة للاستيراد");
        headers = [...new Set(list.flatMap((item) => Object.keys(item || {})))].slice(0, 60);
        rows = list.map((item) =>
          headers.map((header) => {
            const value = item?.[header];
            if (value && typeof value === "object") return JSON.stringify(value).slice(0, 300);
            return String(value ?? "").trim();
          }),
        );
      } else {
        const parsed = parseCsv(text);
        headers = parsed.headers;
        rows = parsed.rows;
      }

      if (!headers.length) throw new Error("تعذّر قراءة الأعمدة من المصدر");
      if (rows.length > MAX_ROWS) rows = rows.slice(0, MAX_ROWS);

      await logIntegration(db, {
        store_id: store.id,
        kind: "import",
        action: "جلب ملف من رابط",
        target: new URL(safe).host,
        status: "success",
        reason: `${rows.length} صفاً · ${headers.length} عموداً`,
        duration_ms: Date.now() - started,
      });
      return { headers, rows, total: rows.length };
    } catch (error) {
      await logIntegration(db, {
        store_id: store.id,
        kind: "import",
        action: "جلب ملف من رابط",
        target: (() => { try { return new URL(safe).host; } catch { return ""; } })(),
        status: "failed",
        reason: String(error?.message || error),
        duration_ms: Date.now() - started,
      });
      throw error;
    }
  });

export const importOrders = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rows: z.array(z.any()).min(1).max(MAX_ROWS),
      file_name: z.string().max(160).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await requireImport(context, "orders.write");
    await assertPlanFeature(db, store.id, "imports");
    const errors = [];
    let created = 0;
    let skipped = 0;
    let failed = 0;
    let customersCreated = 0;

    const existingOrders = asArray(await db.Order.filter({ store_id: store.id }, { limit: 500 }));
    const orderNumbers = new Set(existingOrders.map((order) => String(order.order_number || "").trim()).filter(Boolean));
    const customers = asArray(await db.Customer.filter({ store_id: store.id }, { limit: 500 }));
    const byPhone = new Map(customers.map((customer) => [String(customer.phone || "").trim(), customer]));
    const products = asArray(await db.Product.filter({ store_id: store.id }, { limit: 500 }));
    const productByName = new Map(products.map((product) => [String(product.name || "").trim().toLowerCase(), product]));

    for (let index = 0; index < data.rows.length; index += 1) {
      const line = index + 2;
      const row = data.rows[index] && typeof data.rows[index] === "object" ? data.rows[index] : {};
      const customerName = text(row.customer_name, 80);
      const phone = normalizePhone(row.phone);
      if (customerName.length < 2) {
        failed += 1;
        errors.push(`الصف ${line}: اسم الزبون مطلوب`);
        continue;
      }
      if (!/^0[567]\d{8}$/.test(phone)) {
        failed += 1;
        errors.push(`الصف ${line}: رقم هاتف جزائري غير صالح`);
        continue;
      }
      const quantity = row.quantity === "" || row.quantity === undefined ? 1 : Math.round(Number(row.quantity));
      const unitPrice = row.unit_price === "" || row.unit_price === undefined ? 0 : Math.round(Number(row.unit_price));
      if (!Number.isFinite(quantity) || quantity < 1) {
        failed += 1;
        errors.push(`الصف ${line}: كمية غير صالحة`);
        continue;
      }
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        failed += 1;
        errors.push(`الصف ${line}: سعر وحدة غير صالح`);
        continue;
      }
      const orderNumber = text(row.order_number, 40) || `IMP-${Date.now().toString(36).toUpperCase()}-${index + 1}`;
      if (orderNumbers.has(orderNumber)) {
        skipped += 1;
        errors.push(`الصف ${line}: رقم الطلب ${orderNumber} موجود مسبقاً وتم تجاوزه`);
        continue;
      }

      try {
        let customer = byPhone.get(phone);
        if (!customer) {
          customer = await db.Customer.create({
            store_id: store.id,
            full_name: customerName,
            phone,
            wilaya_name: text(row.wilaya_name, 80),
            municipality: text(row.municipality, 80),
            address: text(row.address, 300),
            source: "import",
          });
          byPhone.set(phone, customer);
          customersCreated += 1;
        }

        const product = productByName.get(text(row.product_name, 120).toLowerCase());
        const lineTotal = Math.round((quantity * (unitPrice || Math.round(Number(product?.price) || 0))));
        const total = row.total === "" || row.total === undefined ? lineTotal : Math.round(Number(row.total));
        const order = await db.Order.create({
          store_id: store.id,
          order_number: orderNumber,
          tracking_token: `${Date.now().toString(36)}${index}`,
          customer_id: customer.id,
          customer_name: customerName,
          phone,
          wilaya_name: text(row.wilaya_name, 80),
          municipality: text(row.municipality, 80),
          address: text(row.address, 300),
          items_count: quantity,
          subtotal: lineTotal,
          total: Number.isFinite(total) ? total : lineTotal,
          status: "new",
          confirmation_status: "pending_confirmation",
          delivery_status: "not_shipped",
          source: "manual",
          source_page: "import",
          notes: text(row.status, 40) ? `الحالة في المصدر: ${text(row.status, 40)}` : "",
        });
        await db.OrderItem.create({
          store_id: store.id,
          order_id: order.id,
          product_id: product?.id || "",
          product_name: product?.name || text(row.product_name, 120) || "منتج مستورد",
          quantity,
          unit_price: unitPrice || Math.round(Number(product?.price) || 0),
          line_total: lineTotal,
        });
        orderNumbers.add(orderNumber);
        created += 1;
      } catch (error) {
        failed += 1;
        errors.push(`الصف ${line}: ${String(error?.message || error).slice(0, 90)}`);
      }
    }

    const job = await logJob(db, {
      store,
      user: context.user,
      type: "orders",
      fileName: data.file_name || "orders.csv",
      total: data.rows.length,
      success: created,
      skipped,
      failed,
      errors,
    });

    await logIntegration(db, {
      store_id: store.id,
      kind: "import",
      action: "استيراد طلبات",
      target: data.file_name || "ملف طلبات",
      status: failed && !created ? "failed" : "success",
      reason: `${created} ناجح · ${skipped} متجاوز · ${failed} فاشل`,
      ref_id: job.id,
    });

    return {
      job_id: job.id,
      total: data.rows.length,
      success: created,
      created,
      updated: 0,
      skipped,
      failed,
      customers_created: customersCreated,
      errors: errors.slice(0, 50),
    };
  });