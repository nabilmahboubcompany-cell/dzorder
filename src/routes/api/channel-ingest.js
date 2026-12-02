import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { autoAssignOrder } from "@/lib/order-assignment.server";
import { assertOrderQuota } from "@/lib/plan-entitlements.server";

// نقطة استقبال موحّدة لطلبات قنوات البيع الخارجية.
// أي منصة تستطيع إرسال طلب إلى هذا الرابط مع رمز القناة الخاص بالمتجر.

const itemSchema = z.object({
  name: z.string().min(1).max(160),
  quantity: z.number().int().min(1).max(50).default(1),
  price: z.number().min(0).max(50_000_000).default(0),
});

const bodySchema = z.object({
  external_id: z.string().min(1).max(120),
  customer_name: z.string().min(2).max(80),
  phone: z.string().min(6).max(24),
  wilaya_code: z.string().max(8).optional().default(""),
  municipality: z.string().max(80).optional().default(""),
  address: z.string().max(300).optional().default(""),
  notes: z.string().max(400).optional().default(""),
  delivery_fee: z.number().min(0).max(100_000).optional(),
  items: z.array(itemSchema).min(1).max(20),
});

const round = (value) => Math.round(Number(value) || 0);
const digits = (value) => String(value || "").replace(/\D/g, "").slice(-9);

const generateOrderNumber = () => {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  return `DZ${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
};

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export const Route = createFileRoute("/api/channel-ingest")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token") || request.headers.get("x-channel-token") || "";
        if (!token) return Response.json({ success: false, message: "missing token" }, { status: 401 });

        const db = context.getBase44().asServiceRole.entities;
        const channel = asArray(await db.ChannelConnection.filter({ ingest_token: token }, { limit: 1 }))[0];
        if (!channel) return Response.json({ success: false, message: "invalid token" }, { status: 401 });
        if (channel.status !== "active") {
          return Response.json({ success: false, message: "channel paused" }, { status: 403 });
        }

        let raw = {};
        try {
          raw = await request.json();
        } catch {
          return Response.json({ success: false, message: "invalid json" }, { status: 400 });
        }

        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ success: false, message: "invalid payload", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
        }
        const data = parsed.data;

        const existing = asArray(
          await db.ChannelInbound.filter({ channel_id: channel.id, external_id: data.external_id }, { limit: 1 }),
        )[0];
        if (existing) {
          return Response.json({ success: true, duplicate: true, order_id: existing.order_id, order_number: existing.order_number });
        }

        const store = await db.Store.get(channel.store_id).catch(() => null);
        if (!store || store.is_suspended) {
          return Response.json({ success: false, message: "store unavailable" }, { status: 403 });
        }

        try {
          await assertOrderQuota(db, store.id);
        } catch (error) {
          await db.ChannelInbound.create({
            store_id: store.id,
            channel_id: channel.id,
            external_id: data.external_id,
            status: "failed",
            error: error?.message || "quota",
          });
          return Response.json({ success: false, message: error?.message || "quota exceeded" }, { status: 429 });
        }

        const phone = digits(data.phone);
        if (phone.length < 9) {
          return Response.json({ success: false, message: "invalid phone" }, { status: 400 });
        }

        const lines = data.items.map((item) => ({
          name: item.name.trim(),
          quantity: item.quantity,
          unit_price: round(item.price),
          line_total: round(item.price) * item.quantity,
        }));
        const subtotal = lines.reduce((sum, line) => sum + line.line_total, 0);
        const deliveryFee = data.delivery_fee ?? round(store.default_delivery_fee ?? 500);
        const total = subtotal + deliveryFee;
        const wilaya = data.wilaya_code
          ? asArray(await db.Wilaya.filter({ code: data.wilaya_code }, { limit: 1 }))[0]
          : null;

        const orderNumber = generateOrderNumber();
        const order = await db.Order.create({
          store_id: store.id,
          order_number: orderNumber,
          tracking_token: (globalThis.crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).replace(/-/g, ""),
          customer_name: data.customer_name.trim(),
          phone,
          wilaya_code: data.wilaya_code,
          wilaya_name: wilaya?.name_ar || "",
          municipality: data.municipality,
          address: data.address,
          items_count: lines.reduce((sum, line) => sum + line.quantity, 0),
          subtotal,
          delivery_fee: deliveryFee,
          total,
          payment_method: "cod",
          status: "new",
          source: "store",
          stock_deducted: false,
          notes: [data.notes, `قناة: ${channel.label}`].filter(Boolean).join(" · "),
        });

        await db.OrderItem.bulkCreate(
          lines.map((line) => ({
            store_id: store.id,
            order_id: order.id,
            product_name: line.name,
            quantity: line.quantity,
            unit_price: line.unit_price,
            line_total: line.line_total,
          })),
        );

        await db.OrderStatusHistory.create({
          store_id: store.id,
          order_id: order.id,
          from_status: "",
          to_status: "new",
          note: `طلب مستورد من ${channel.label}`,
          changed_by: "استقبال القنوات",
        });

        await autoAssignOrder(db, store.id, order);

        await db.ChannelInbound.create({
          store_id: store.id,
          channel_id: channel.id,
          external_id: data.external_id,
          order_id: order.id,
          order_number: orderNumber,
          status: "created",
        });

        await db.ChannelConnection.update(channel.id, {
          orders_count: round(channel.orders_count) + 1,
          last_order_at: new Date().toISOString(),
          last_error: "",
          status: "active",
        });

        return Response.json({ success: true, order_id: order.id, order_number: orderNumber, total });
      },
    },
  },
});