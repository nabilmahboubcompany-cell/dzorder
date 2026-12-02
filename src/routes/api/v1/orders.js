import { createFileRoute } from "@tanstack/react-router";
import { apiJson, authenticateApiRequest, logApiRequest } from "@/lib/api-keys.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, x-api-key",
  "access-control-allow-methods": "GET, OPTIONS",
};

const view = (order) => ({
  id: order.id,
  order_number: order.order_number,
  status: order.status,
  payment_status: order.payment_status,
  customer_name: order.customer_name,
  phone: order.phone,
  wilaya_name: order.wilaya_name || "",
  total: round(order.total),
  created_at: order.created_date || "",
});

export const Route = createFileRoute("/api/v1/orders")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request, context }) => {
        const db = context.getBase44().asServiceRole.entities;
        const auth = await authenticateApiRequest({ db, request, scope: "orders:read" });
        if (auth.response) {
          if (auth.record) await logApiRequest(db, auth.record, { request, status: auth.response.status, started: auth.started, error: "auth" });
          return auth.response;
        }
        try {
          const url = new URL(request.url);
          const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));
          const status = url.searchParams.get("status");
          const query = { store_id: auth.record.store_id };
          if (status) query.status = status;
          const rows = asArray(await db.Order.filter(query, { sort: "-created_date", limit }));
          await logApiRequest(db, auth.record, { request, status: 200, started: auth.started });
          return apiJson({ data: rows.map(view), count: rows.length });
        } catch (error) {
          await logApiRequest(db, auth.record, { request, status: 500, started: auth.started, error: error?.message });
          return apiJson({ error: "server_error", message: "تعذّر تنفيذ الطلب" }, 500);
        }
      },
    },
  },
});