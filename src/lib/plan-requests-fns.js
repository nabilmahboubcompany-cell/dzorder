import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const asArray = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

// Public lead form on the marketing site: a seller who outgrew the published
// plans asks for a written offer. Anyone can submit; only admins can read.
export const submitCustomPlanRequest = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().min(2).max(80),
      store_name: z.string().trim().min(2).max(80),
      email: z.string().trim().max(120).optional().default(""),
      phone: z.string().trim().max(30).optional().default(""),
      orders_per_month: z.coerce.number().int().min(0).max(1000000).optional().default(0),
      team_size: z.coerce.number().int().min(0).max(10000).optional().default(0),
      needs: z.string().trim().min(10).max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole.entities;
    if (!data.email && !data.phone) throw new Error("اترك بريداً إلكترونياً أو رقم هاتف حتى نتواصل معك");

    const request = await db.CustomPlanRequest.create({
      name: data.name,
      store_name: data.store_name,
      email: data.email,
      phone: data.phone,
      orders_per_month: data.orders_per_month,
      team_size: data.team_size,
      needs: data.needs,
      status: "new",
    });

    await db.PlatformAuditLog.create({
      actor_name: data.name,
      actor_email: data.email,
      action: "custom_plan_request",
      target_type: "CustomPlanRequest",
      target_id: request.id,
      target_name: data.store_name,
      details: `طلبية/شهر: ${data.orders_per_month} · فريق: ${data.team_size}`,
    }).catch(() => null);

    return { ok: true };
  });

export const listCustomPlanRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user?.role !== "admin") {
      throw Object.assign(new Error("هذه الصفحة للإدارة فقط"), { status: 403 });
    }
    const db = context.getBase44().asServiceRole.entities;
    const rows = asArray(await db.CustomPlanRequest.list({ sort: "-created_date", limit: 100 }));
    return rows.map((row) => ({
      id: row.id,
      created_date: row.created_date,
      name: row.name || "",
      store_name: row.store_name || "",
      email: row.email || "",
      phone: row.phone || "",
      orders_per_month: Number(row.orders_per_month) || 0,
      team_size: Number(row.team_size) || 0,
      needs: row.needs || "",
      status: row.status || "new",
      admin_note: row.admin_note || "",
    }));
  });

export const updateCustomPlanRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      status: z.enum(["new", "contacted", "closed"]).optional(),
      admin_note: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    if (context.user?.role !== "admin") {
      throw Object.assign(new Error("هذه العملية للإدارة فقط"), { status: 403 });
    }
    const db = context.getBase44().asServiceRole.entities;
    const patch = {};
    if (data.status) patch.status = data.status;
    if (typeof data.admin_note === "string") patch.admin_note = data.admin_note;
    if (!Object.keys(patch).length) return { ok: true };
    await db.CustomPlanRequest.update(data.id, patch);
    return { ok: true };
  });