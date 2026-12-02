import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { generateApiKey, hashApiKey } from "@/lib/api-keys.server";
import { API_SCOPE_VALUES } from "@/lib/api-scopes";
import { logIntegration } from "@/lib/integration-log.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  requirePermission(access, "store.manage");
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

const view = (row) => ({
  id: row.id,
  name: row.name,
  prefix: row.prefix,
  scopes: Array.isArray(row.scopes) ? row.scopes : [],
  rate_limit_per_min: Number(row.rate_limit_per_min || 60),
  is_active: row.is_active !== false,
  last_used_at: row.last_used_at || "",
  request_count: Number(row.request_count || 0),
  created_date: row.created_date || "",
});

export const listApiKeys = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await storeContext(context);
    const rows = asArray(await db.ApiKey.filter({ store_id: store.id }, { sort: "-created_date", limit: 50 }));
    return rows.map(view);
  });

export const createApiKey = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(60),
      scopes: z.array(z.enum(API_SCOPE_VALUES)).min(1).max(API_SCOPE_VALUES.length),
      rate_limit_per_min: z.number().int().min(10).max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const { key, prefix } = generateApiKey();
    const record = await db.ApiKey.create({
      store_id: store.id,
      name: data.name,
      prefix,
      key_hash: await hashApiKey(key),
      scopes: data.scopes,
      rate_limit_per_min: data.rate_limit_per_min || 60,
      is_active: true,
    });
    await logIntegration(db, {
      store_id: store.id,
      kind: "api",
      action: "إنشاء مفتاح API",
      target: data.name,
      status: "success",
      ref_id: record.id,
    });
    // The plaintext key is returned exactly once and never stored.
    return { id: record.id, key, prefix, scopes: data.scopes };
  });

export const revokeApiKey = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const record = await db.ApiKey.get(data.id).catch(() => null);
    if (!record || record.store_id !== store.id) throw new Error("المفتاح غير موجود");
    await db.ApiKey.update(record.id, { is_active: false, revoked_at: new Date().toISOString() });
    await logIntegration(db, {
      store_id: store.id,
      kind: "api",
      action: "إلغاء مفتاح API",
      target: record.name || record.prefix,
      status: "success",
      ref_id: record.id,
    });
    return { success: true };
  });

export const listApiRequestLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(1).max(100).optional() }).optional())
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const rows = asArray(await db.ApiRequestLog.filter(
      { store_id: store.id },
      { sort: "-created_date", limit: data?.limit || 50 },
    ));
    return rows.map((row) => ({
      id: row.id,
      key_name: row.key_name || "",
      method: row.method,
      path: row.path,
      status_code: Number(row.status_code || 0),
      duration_ms: Number(row.duration_ms || 0),
      error: row.error || "",
      created_date: row.created_date || "",
    }));
  });