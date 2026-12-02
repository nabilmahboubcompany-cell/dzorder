import { createFileRoute } from "@tanstack/react-router";
import { authenticateApiRequest } from "@/lib/api-keys.server";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

// Temporary self-check: exercises the API-key auth path with a synthesized request.
export const Route = createFileRoute("/api/t7check")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const db = context.getBase44().asServiceRole.entities;
        const key = new URL(request.url).searchParams.get("k") || "";
        const synthetic = new Request("https://app.local/api/v1/products?limit=2", {
          headers: { "x-api-key": key },
        });
        const auth = await authenticateApiRequest({ db, request: synthetic, scope: "products:read" });
        if (auth.response) {
          return Response.json({ ok: false, status: auth.response.status, body: await auth.response.json() });
        }
        const rows = asArray(await db.Product.filter({ store_id: auth.record.store_id }, { limit: 2 }));
        return Response.json({ ok: true, key: auth.record.name, count: rows.length });
      },
    },
  },
});