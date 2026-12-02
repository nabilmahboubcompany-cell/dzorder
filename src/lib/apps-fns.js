import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { APP_CATALOG, appMeta } from "@/lib/apps-catalog";
import { syncAppProducts } from "@/lib/apps.server";
import { logIntegration } from "@/lib/integration-log.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const APP_KEYS = APP_CATALOG.map((app) => app.key);

const publicConfig = (config = {}) => ({
  api_url: config.api_url || "",
  has_key: !!config.api_key,
  has_secret: !!config.api_secret,
});

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  requirePermission(access, "store.manage");
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, store: access.store, access };
}

export const listApps = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    const connections = asArray(await db.AppConnection.filter({ store_id: store.id }, { limit: 20 }));
    const byKey = new Map(connections.map((row) => [row.app_key, row]));
    return APP_CATALOG.map((app) => {
      const connection = byKey.get(app.key);
      return {
        ...app,
        status: connection?.status === "enabled" ? "enabled" : "disabled",
        config: publicConfig(connection?.config),
        scopes: Array.isArray(connection?.scopes) ? connection.scopes : [],
        last_sync_at: connection?.last_sync_at || "",
        last_status: connection?.last_status || "never",
        last_message: connection?.last_message || "",
        synced_products: Number(connection?.synced_products || 0),
        sync_count: Number(connection?.sync_count || 0),
      };
    });
  });

export const saveAppConnection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      app_key: z.enum(APP_KEYS),
      enabled: z.boolean(),
      config: z
        .object({
          api_url: z.string().max(500).optional(),
          api_key: z.string().max(500).optional(),
          api_secret: z.string().max(500).optional(),
        })
        .optional(),
      scopes: z.array(z.string().max(60)).max(20).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const meta = appMeta(data.app_key);
    const existing = asArray(await db.AppConnection.filter(
      { store_id: store.id, app_key: data.app_key },
      { limit: 1 },
    ))[0];

    const config = { ...(existing?.config || {}) };
    for (const [key, value] of Object.entries(data.config || {})) {
      if (value === undefined) continue;
      if (value === "" && ["api_key", "api_secret"].includes(key)) continue; // keep an existing secret when the field is left empty
      config[key] = value;
    }

    const payload = {
      store_id: store.id,
      app_key: data.app_key,
      name: meta?.name || data.app_key,
      status: data.enabled ? "enabled" : "disabled",
      scopes: data.scopes?.length ? data.scopes : existing?.scopes || [],
      config,
    };
    const saved = existing
      ? await db.AppConnection.update(existing.id, payload)
      : await db.AppConnection.create(payload);

    await logIntegration(db, {
      store_id: store.id,
      kind: "app",
      action: data.enabled ? "تفعيل التطبيق" : "تعطيل التطبيق",
      target: payload.name,
      status: "success",
      ref_id: data.app_key,
    });

    return { id: saved.id, status: saved.status };
  });

export const syncAppNow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ app_key: z.enum(APP_KEYS) }))
  .handler(async ({ data, context }) => {
    const { db, store, access } = await storeContext(context);
    requirePermission(access, "products.write");
    if (data.app_key === "google_sheets") {
      throw new Error("مزامنة Google Sheets تُدار من صفحة Google Sheets");
    }
    const connection = asArray(await db.AppConnection.filter(
      { store_id: store.id, app_key: data.app_key },
      { limit: 1 },
    ))[0];
    if (!connection) throw new Error("فعّل التطبيق أولاً");
    if (connection.status !== "enabled") throw new Error("التطبيق معطّل — فعّله ثم أعد المزامنة");

    const meta = appMeta(data.app_key);
    const started = Date.now();
    try {
      const result = await syncAppProducts({ db, store, connection });
      await db.AppConnection.update(connection.id, {
        last_sync_at: new Date().toISOString(),
        last_status: "success",
        last_message: `${result.created} جديد · ${result.updated} محدّث`,
        synced_products: result.total,
        sync_count: Number(connection.sync_count || 0) + 1,
      });
      await logIntegration(db, {
        store_id: store.id,
        kind: "app",
        action: "مزامنة منتجات",
        target: meta?.name || data.app_key,
        status: "success",
        reason: `${result.created} جديد · ${result.updated} محدّث من ${result.fetched}`,
        duration_ms: Date.now() - started,
        ref_id: data.app_key,
      });
      return result;
    } catch (error) {
      await db.AppConnection.update(connection.id, {
        last_sync_at: new Date().toISOString(),
        last_status: "failed",
        last_message: String(error?.message || error).slice(0, 300),
        sync_count: Number(connection.sync_count || 0) + 1,
      });
      await logIntegration(db, {
        store_id: store.id,
        kind: "app",
        action: "مزامنة منتجات",
        target: meta?.name || data.app_key,
        status: "failed",
        reason: String(error?.message || error),
        duration_ms: Date.now() - started,
        ref_id: data.app_key,
        retryable: true,
      });
      throw error;
    }
  });

export const listAppLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ app_key: z.enum(APP_KEYS).optional(), limit: z.number().int().min(1).max(100).optional() }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const meta = data.app_key ? appMeta(data.app_key) : null;
    const query = { store_id: store.id, kind: "app" };
    if (meta) query.target = meta.name;
    const rows = asArray(await db.IntegrationLog.filter(query, { sort: "-created_date", limit: data.limit || 30 }));
    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      status: row.status,
      reason: row.reason || "",
      duration_ms: Number(row.duration_ms || 0),
      created_date: row.created_date || "",
    }));
  });