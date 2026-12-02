import { createFileRoute } from "@tanstack/react-router";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const escapeXml = (value) =>
  String(value ?? "").replace(/[<>&'"]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[char]);

// خريطة موقع بسيطة: المنتجات المنشورة في المتاجر المنشورة.
export const Route = createFileRoute("/api/sitemap")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const db = context.getBase44().asServiceRole.entities;
        const origin = new URL(request.url).origin;
        const stores = asArray(
          await db.Store.filter({ is_published: true }, { sort: "-updated_date", limit: 500 }),
        ).filter((store) => store.slug && !store.is_suspended);

        const entries = [];
        for (const store of stores) {
          const products = asArray(
            await db.Product.filter(
              { store_id: store.id, is_active: true, publish_status: "published" },
              { sort: "-updated_date", limit: 1000 },
            ),
          );
          for (const product of products) {
            if (!product.slug) continue;
            entries.push({
              loc: `${origin}/shop/${store.slug}/${product.slug}`,
              lastmod: String(product.updated_date || product.created_date || "").slice(0, 10),
            });
          }
        }

        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries.map(
            (entry) =>
              `  <url><loc>${escapeXml(entry.loc)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ""}</url>`,
          ),
          "</urlset>",
        ].join("\n");

        return new Response(body, {
          headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=1800" },
        });
      },
    },
  },
});