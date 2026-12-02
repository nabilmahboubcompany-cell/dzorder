import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { fetchSheetRows, runDueSheetSyncs, runSheetSync } from "@/lib/sheets.server";
import { logIntegration } from "@/lib/integration-log.server";
import { validateWebhookUrl } from "@/lib/webhook-retry.js";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const view = (row) => ({
  id: row.id,
  name: row.name,
  sheet_url: row.sheet_url,
  sheet_name: row.sheet_name || "",
  script_url: row.script_url || "",
  direction: row.direction || "pull",
  columns: Array.isArray(row.columns) ? row.columns : [],
  schedule_minutes: Number(row.schedule_minutes || 0),
  is_enabled: row.is_enabled !== false,
  last_run_at: row.last_run_at || "",
  last_status: row.last_status || "never",
  last_message: row.last_message || "",
  pulled_count: Number(row.pulled_count || 0),
  pushed_count: Number(row.pushed_count || 0),
  conflicts: Array.isArray(row.conflicts) ? row.conflicts : [],
});

export const listSheetSyncs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    const rows = asArray(await db.SheetSync.filter({ store_id: store.id }, { sort: "-created_date", limit: 30 }));
    return rows.map(view);
  });

export const previewSheet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      sheet_url: z.string().min(8).max(500),
      sheet_name: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await storeContext(context);
    const { headers, rows } = await fetchSheetRows({ sheet_url: data.sheet_url, sheet_name: data.sheet_name || "" });
    return { headers, preview: rows.slice(0, 10), total: rows.length };
  });

export const saveSheetSync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(64).optional(),
      name: z.string().min(2).max(80),
      sheet_url: z.string().min(8).max(500),
      sheet_name: z.string().max(120).optional(),
      script_url: z.string().max(500).optional(),
      direction: z.enum(["pull", "push", "two_way"]),
      columns: z.array(z.object({ local: z.string().max(40), remote: z.string().max(120) })).max(10).optional(),
      schedule_minutes: z.union([z.literal(0), z.literal(15)]).optional(),
      is_enabled: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    if (!validateWebhookUrl(data.sheet_url)) throw new Error("رابط الجدول غير صالح: يجب أن يكون HTTPS عاماً");
    if (data.script_url && !validateWebhookUrl(data.script_url)) {
      throw new Error("رابط Apps Script غير صالح: يجب أن يكون HTTPS عاماً");
    }
    if (data.direction !== "pull" && !data.script_url) {
      throw new Error("الاتجاه الذي اخترته يكتب في الجدول — أضف رابط Apps Script");
    }

    const payload = {
      store_id: store.id,
      name: data.name,
      sheet_url: data.sheet_url,
      sheet_name: data.sheet_name || "",
      script_url: data.script_url || "",
      direction: data.direction,
      columns: data.columns || [],
      schedule_minutes: data.schedule_minutes || 0,
      is_enabled: data.is_enabled !== false,
    };

    const existing = data.id
      ? await db.SheetSync.get(data.id).catch(() => null)
      : null;
    if (existing && existing.store_id !== store.id) throw new Error("المزامنة غير موجودة");

    const saved = existing ? await db.SheetSync.update(existing.id, payload) : await db.SheetSync.create(payload);
    await logIntegration(db, {
      store_id: store.id,
      kind: "sheets",
      action: existing ? "تعديل مزامنة جدول" : "إنشاء مزامنة جدول",
      target: payload.name,
      status: "success",
      ref_id: saved.id,
    });
    return { id: saved.id };
  });

export const deleteSheetSync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const row = await db.SheetSync.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("المزامنة غير موجودة");
    await db.SheetSync.delete(row.id);
    return { success: true };
  });

export const runSheetSyncNow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const sync = await db.SheetSync.get(data.id).catch(() => null);
    if (!sync || sync.store_id !== store.id) throw new Error("المزامنة غير موجودة");
    if (!sync.is_enabled) throw new Error("المزامنة معطّلة");
    return runSheetSync({ db, store, sync });
  });

export const runDueSheets = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    const results = await runDueSheetSyncs({ db, store });
    return { ran: results.length, results };
  });

export const resolveSheetConflict = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      sku: z.string().max(80),
      choice: z.enum(["local", "remote"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const sync = await db.SheetSync.get(data.id).catch(() => null);
    if (!sync || sync.store_id !== store.id) throw new Error("المزامنة غير موجودة");
    const conflicts = Array.isArray(sync.conflicts) ? sync.conflicts : [];
    const conflict = conflicts.find((item) => (item.sku || item.name) === data.sku);
    if (!conflict) throw new Error("التعارض لم يعد موجوداً");

    if (data.choice === "remote") {
      await db.Product.update(conflict.product_id, {
        price: Number(conflict.remote?.price) || 0,
        stock_quantity: Math.max(0, Number(conflict.remote?.stock_quantity) || 0),
      });
    } else {
      if (!sync.script_url) throw new Error("لا يوجد رابط Apps Script لكتابة النسخة المحلية في الجدول");
      const safe = validateWebhookUrl(sync.script_url);
      const response = await fetch(safe, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sheet: sync.sheet_name || "",
          rows: [
            {
              sku: conflict.sku || "",
              name: conflict.name,
              price: Number(conflict.local?.price) || 0,
              stock_quantity: Number(conflict.local?.stock_quantity) || 0,
            },
          ],
        }),
      });
      if (!response.ok) throw new Error(`رفض Apps Script الكتابة (HTTP ${response.status})`);
    }

    const remaining = conflicts.filter((item) => item !== conflict);
    await db.SheetSync.update(sync.id, {
      conflicts: remaining,
      last_status: remaining.length ? "conflicts" : "success",
      last_message: remaining.length ? `بقي ${remaining.length} تعارض` : "تم حل كل التعارضات",
    });
    await logIntegration(db, {
      store_id: store.id,
      kind: "sheets",
      action: "حل تعارض",
      target: sync.name,
      status: "success",
      reason: `${conflict.name} — ${data.choice === "local" ? "اعتماد المحلي" : "اعتماد الجدول"}`,
      ref_id: sync.id,
    });
    return { remaining: remaining.length };
  });