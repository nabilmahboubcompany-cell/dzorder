import { createFileRoute } from "@tanstack/react-router";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const plain = (value) =>
  String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 480);

const money = (value) => `${Math.max(0, Math.round(Number(value) || 0))}.00 DZD`;

// كتالوج عام لكل متجر: XML متوافق مع Google Merchant وCSV متوافق مع Meta.
// يُبنى من قاعدة البيانات عند كل طلب، فالسعر والمخزون محدّثان دائماً.
export const Route = createFileRoute("/api/feed/$slug")({
  server: {
    handlers: {
      GET: async ({ request, params, context }) => {
        const url = new URL(request.url);
        const format = (url.searchParams.get("format") || "xml").toLowerCase();
        const db = context.getBase44().asServiceRole.entities;

        const store = asArray(await db.Store.filter({ slug: params.slug }, { limit: 1 }))[0];
        if (!store || store.is_published === false || store.is_suspended) {
          return new Response("Feed not found", { status: 404 });
        }

        const products = asArray(
          await db.Product.filter({ store_id: store.id, is_active: true }, { sort: "created_date", limit: 500 }),
        ).filter(
          (product) =>
            Number(product.price) > 0 &&
            (product.publish_status || "published") === "published" &&
            product.hide_when_out_of_stock !== true,
        );

        const origin = url.origin;
        const rows = products.map((product) => {
          const tracked = store.inventory_tracking_enabled !== false && product.track_inventory !== false;
          const stock = Math.max(0, Math.round(Number(product.stock_quantity) || 0));
          return {
            id: product.id,
            title: product.name || "",
            description: plain(product.short_description || product.description || product.name || ""),
            availability: !tracked || stock > 0 ? "in stock" : "out of stock",
            price: money(product.price),
            link: `${origin}/shop/${store.slug}/${product.slug || product.id}`,
            image: product.images?.[0] || "",
            brand: product.brand || store.name || "",
            quantity: tracked ? stock : 999,
          };
        });

        const stamp = new Date().toUTCString();
        const headers = {
          "Cache-Control": "public, max-age=300, s-maxage=300",
          "Last-Modified": stamp,
        };

        if (format === "csv") {
          const head = [
            "id",
            "title",
            "description",
            "availability",
            "condition",
            "price",
            "link",
            "image_link",
            "brand",
            "quantity_to_sell_on_facebook",
          ];
          const lines = [head.map(csvCell).join(",")];
          for (const row of rows) {
            lines.push(
              [
                row.id,
                row.title,
                row.description,
                row.availability,
                "new",
                row.price,
                row.link,
                row.image,
                row.brand,
                row.quantity,
              ]
                .map(csvCell)
                .join(","),
            );
          }
          return new Response(`\uFEFF${lines.join("\n")}`, {
            headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" },
          });
        }

        const items = rows
          .map(
            (row) => `    <item>
      <g:id>${esc(row.id)}</g:id>
      <g:title>${esc(row.title)}</g:title>
      <g:description>${esc(row.description)}</g:description>
      <g:link>${esc(row.link)}</g:link>
      ${row.image ? `<g:image_link>${esc(row.image)}</g:image_link>` : ""}
      <g:availability>${row.availability}</g:availability>
      <g:price>${esc(row.price)}</g:price>
      <g:condition>new</g:condition>
      <g:brand>${esc(row.brand)}</g:brand>
      <g:quantity_to_sell_on_facebook>${row.quantity}</g:quantity_to_sell_on_facebook>
    </item>`,
          )
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(store.name || store.slug)}</title>
    <link>${esc(`${origin}/shop/${store.slug}`)}</link>
    <description>${esc(store.description || store.name || "")}</description>
${items}
  </channel>
</rss>`;

        return new Response(xml, {
          headers: { ...headers, "Content-Type": "application/xml; charset=utf-8" },
        });
      },
    },
  },
});