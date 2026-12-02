import { createFileRoute } from "@tanstack/react-router";
import { apiJson, authenticateApiRequest, logApiRequest } from "@/lib/api-keys.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, x-api-key",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

const view = (product) => ({
  id: product.id,
  name: product.name,
  sku: product.sku || "",
  price: round(product.price),
  stock_quantity: round(product.stock_quantity),
  is_active: product.is_active !== false,
  updated_at: product.updated_date || "",
});

const slugify = (name) =>
  `${String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "product"}-${Date.now().toString(36)}`;

// Merchant API: authenticated with a store API key, never with a user session.
export const Route = createFileRoute("/api/v1/products")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request, context }) => {
        const db = context.getBase44().asServiceRole.entities;
        const auth = await authenticateApiRequest({ db, request, scope: "products:read" });
        if (auth.response) {
          if (auth.record) await logApiRequest(db, auth.record, { request, status: auth.response.status, started: auth.started, error: "auth" });
          return auth.response;
        }
        try {
          const url = new URL(request.url);
          const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));
          const rows = asArray(await db.Product.filter(
            { store_id: auth.record.store_id },
            { sort: "-created_date", limit },
          ));
          const response = apiJson({ data: rows.map(view), count: rows.length });
          await logApiRequest(db, auth.record, { request, status: 200, started: auth.started });
          return response;
        } catch (error) {
          await logApiRequest(db, auth.record, { request, status: 500, started: auth.started, error: error?.message });
          return apiJson({ error: "server_error", message: "تعذّر تنفيذ الطلب" }, 500);
        }
      },
      POST: async ({ request, context }) => {
        const db = context.getBase44().asServiceRole.entities;
        const auth = await authenticateApiRequest({ db, request, scope: "products:write" });
        if (auth.response) {
          if (auth.record) await logApiRequest(db, auth.record, { request, status: auth.response.status, started: auth.started, error: "auth" });
          return auth.response;
        }
        try {
          const body = await request.json().catch(() => ({}));
          const name = String(body.name || "").trim().slice(0, 120);
          const price = round(body.price);
          if (name.length < 2) return apiJson({ error: "invalid_name", message: "اسم المنتج مطلوب" }, 422);
          if (price <= 0) return apiJson({ error: "invalid_price", message: "السعر يجب أن يكون أكبر من صفر" }, 422);
          const created = await db.Product.create({
            store_id: auth.record.store_id,
            name,
            price,
            sku: String(body.sku || "").trim().slice(0, 60),
            stock_quantity: Math.max(0, round(body.stock_quantity)),
            short_description: String(body.description || "").trim().slice(0, 300),
            slug: slugify(name),
            is_active: true,
          });
          await logApiRequest(db, auth.record, { request, status: 201, started: auth.started });
          return apiJson({ data: view(created) }, 201);
        } catch (error) {
          await logApiRequest(db, auth.record, { request, status: 500, started: auth.started, error: error?.message });
          return apiJson({ error: "server_error", message: "تعذّر إنشاء المنتج" }, 500);
        }
      },
    },
  },
});