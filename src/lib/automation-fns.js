import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { runAutomationEngine } from "@/lib/automation.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

async function runnerContext(context) {
  const base44 = context.getBase44();
  const access = await resolveStoreAccess(base44, context.user);
  if (!access.store) throw Object.assign(new Error("لا يوجد متجر مرتبط بحسابك"), { status: 403 });
  requirePermission(access, "store.manage");
  return { base44, db: base44.asServiceRole.entities, store: access.store };
}

export const getAutomationRunner = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { db, store } = await runnerContext(context);

    const [runPage, pendingPage, activeRules] = await Promise.all([
      db.AutomationRun.filter({ store_id: store.id }, { sort: "-started_at", limit: 20 }),
      db.CampaignRecipient.filter(
        { store_id: store.id, source: "automation", status: "pending" },
        { sort: "scheduled_at", limit: 300 },
      ),
      db.AutomationRule.count({ store_id: store.id, is_active: true }),
    ]);

    const now = Date.now();
    const pending = asArray(pendingPage);
    const due = pending.filter((row) => !row.scheduled_at || new Date(row.scheduled_at).getTime() <= now).length;

    return {
      runs: asArray(runPage).map((run) => ({
        id: run.id,
        source: run.source || "scheduled",
        started_at: run.started_at || run.created_date,
        duration_ms: round(run.duration_ms),
        queued: round(run.queued),
        dispatched: round(run.dispatched),
        ready: round(run.ready),
        skipped: round(run.skipped),
        deferred: round(run.deferred),
        status: run.status || "success",
        error: run.error || "",
        description: run.description || "",
      })),
      activeRules,
      due,
      later: pending.length - due,
      hasWebhook: !!store.order_webhook_url,
    };
  });

export const runAutomationNow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { base44, store } = await runnerContext(context);
    const result = await runAutomationEngine({ base44, storeId: store.id, source: "manual" });
    const row = result.results[0] || {};
    if (row.error) throw new Error("تعذر تشغيل المنفّذ، تحقق من السجلات وأعد المحاولة");
    return {
      queued: round(row.queued),
      dispatched: round(row.dispatched),
      ready: round(row.ready),
      skipped: round(row.skipped),
      deferred: round(row.deferred),
    };
  });