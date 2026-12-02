import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { retryWebhookDeliveryById } from "@/lib/webhook.server";
import { syncAppProducts } from "@/lib/apps.server";
import { runSheetSync } from "@/lib/sheets.server";
import { logIntegration } from "@/lib/integration-log.server";
import { INTEGRATION_KINDS } from "@/lib/integration-kinds";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const KIND_VALUES = INTEGRATION_KINDS.map((kind) => kind.value);

async function storeContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

export const listIntegrationLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        kind: z.enum(KIND_VALUES).optional(),
        status: z.enum(["success", "failed", "skipped"]).optional(),
        failed_only: z.boolean().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const { db, store } = await storeContext(context);
    const query = { store_id: store.id };
    if (data?.kind) query.kind = data.kind;
    if (data?.failed_only) query.status = "failed";
    else if (data?.status) query.status = data.status;

    const [rows, success, failed, skipped] = await Promise.all([
      db.IntegrationLog.filter(query, { sort: "-created_date", limit: data?.limit || 60 }),
      db.IntegrationLog.count({ store_id: store.id, status: "success" }).catch(() => 0),
      db.IntegrationLog.count({ store_id: store.id, status: "failed" }).catch(() => 0),
      db.IntegrationLog.count({ store_id: store.id, status: "skipped" }).catch(() => 0),
    ]);

    return {
      counts: { success, failed, skipped, total: success + failed + skipped },
      items: asArray(rows).map((row) => ({
        id: row.id,
        kind: row.kind,
        action: row.action,
        target: row.target || "",
        status: row.status,
        reason: row.reason || "",
        duration_ms: Number(row.duration_ms || 0),
        attempts: Number(row.attempts || 1),
        ref_id: row.ref_id || "",
        retryable: !!row.retryable,
        created_date: row.created_date || "",
      })),
    };
  });

export const retryIntegrationLog = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { base44, db, store } = await storeContext(context);
    const row = await db.IntegrationLog.get(data.id).catch(() => null);
    if (!row || row.store_id !== store.id) throw new Error("السجل غير موجود");
    if (row.status !== "failed") throw new Error("يمكن إعادة المحاولة على المحاولات الفاشلة فقط");
    const started = Date.now();

    if (row.kind === "webhook" && row.ref_id) {
      const result = await retryWebhookDeliveryById({ base44, storeId: store.id, deliveryId: row.ref_id });
      return { status: result.status, message: result.status === "delivered" ? "تم التسليم" : "لم ينجح الإرسال بعد" };
    }

    if (row.kind === "app" && row.ref_id) {
      const connection = asArray(await db.AppConnection.filter(
        { store_id: store.id, app_key: row.ref_id },
        { limit: 1 },
      ))[0];
      if (!connection) throw new Error("التطبيق لم يعد مربوطاً");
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
        action: "إعادة مزامنة",
        target: connection.name || row.target,
        status: "success",
        reason: `${result.created} جديد · ${result.updated} محدّث`,
        duration_ms: Date.now() - started,
        ref_id: connection.app_key,
      });
      return { status: "success", message: `${result.created} جديد · ${result.updated} محدّث` };
    }

    if (row.kind === "sheets" && row.ref_id) {
      const sync = await db.SheetSync.get(row.ref_id).catch(() => null);
      if (!sync || sync.store_id !== store.id) throw new Error("المزامنة لم تعد موجودة");
      const result = await runSheetSync({ db, store, sync });
      return { status: "success", message: result.message };
    }

    throw new Error("هذا النوع لا يدعم الإعادة التلقائية — أعد العملية من صفحتها");
  });