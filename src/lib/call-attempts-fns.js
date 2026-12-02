import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";
import { CALL_OUTCOME_VALUES } from "@/lib/confirmation-script";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// سجل محاولات المكالمة لطلب واحد: من اتصل، بماذا عاد، وماذا كتب.
export const listOrderCallAttempts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) return { attempts: [], summary: {} };
    requirePermission(access, "orders.read");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const rows = asArray(
      await db.CallAttempt.filter(
        { store_id: store.id, order_id: order.id },
        { sort: "-called_at", limit: 50 },
      ),
    );

    const summary = {};
    rows.forEach((row) => {
      summary[row.outcome] = (summary[row.outcome] || 0) + 1;
    });

    return {
      attempts: rows.map((row) => ({
        id: row.id,
        outcome: row.outcome,
        note: row.note || "",
        agent_name: row.agent_name || "",
        duration_seconds: Number(row.duration_seconds) || 0,
        called_at: row.called_at || row.created_date,
      })),
      summary,
    };
  });

// تسجيل نتيجة اتصال واحد. لا يغيّر حالة الطلب: التأكيد والرفض يبقيان
// قراراً منفصلاً في مركز التأكيد حتى يمرّا على منطق المخزون.
export const logCallAttempt = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(64),
      outcome: z.enum(CALL_OUTCOME_VALUES),
      note: z.string().max(400).optional().nullable(),
      duration_seconds: z.number().int().min(0).max(7200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");
    requirePermission(access, "orders.write");

    const order = await db.Order.get(data.order_id).catch(() => null);
    if (!order || order.store_id !== store.id) {
      throw Object.assign(new Error("الطلب غير موجود"), { status: 404 });
    }

    const record = await db.CallAttempt.create({
      store_id: store.id,
      order_id: order.id,
      order_number: order.order_number || "",
      customer_name: order.customer_name || "",
      phone: order.phone || "",
      outcome: data.outcome,
      note: (data.note || "").trim(),
      agent_id: context.user.id || "",
      agent_name: context.user.full_name || context.user.email || "",
      duration_seconds: data.duration_seconds || 0,
      called_at: new Date().toISOString(),
    });

    return { id: record.id, outcome: record.outcome, called_at: record.called_at };
  });