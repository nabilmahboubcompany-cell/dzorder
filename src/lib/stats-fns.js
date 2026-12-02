import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { requirePermission, resolveStoreAccess } from "@/lib/team-access";

const asArray = (result) => (Array.isArray(result) ? result : (result?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

export const getSellerStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }))
  .handler(async ({ data, context }) => {
    if (data.from > data.to) throw new Error("تاريخ البداية يجب أن يسبق تاريخ النهاية");
    const base44 = context.getBase44();
    const access = await resolveStoreAccess(base44, context.user);
    if (!access.store) return { orders: [], items: [], customers: [] };
    requirePermission(access, "orders.read");
    requirePermission(access, "finance.read");

    const db = base44.asServiceRole.entities;
    const from = new Date(data.from + "T00:00:00+01:00").toISOString();
    const to = new Date(data.to + "T23:59:59+01:00").toISOString();
    const orderRows = await db.Order.filter({
      store_id: access.store.id,
      created_date: { $gte: from, $lte: to },
    }, { sort: "-created_date", limit: 500 });
    const orders = asArray(orderRows);
    const orderIds = orders.map((order) => order.id);
    const [itemRows, customerRows] = await Promise.all([
      orderIds.length
        ? db.OrderItem.filter({ store_id: access.store.id, order_id: { $in: orderIds } }, { limit: 1000 })
        : Promise.resolve([]),
      db.Customer.filter({ store_id: access.store.id }, { limit: 500 }),
    ]);

    return {
      orders: orders.map((order) => ({
        id: order.id,
        created_date: order.created_date,
        status: order.status,
        wilaya_name: order.wilaya_name || "",
        total: round(order.total),
      })),
      items: asArray(itemRows).map((item) => ({
        order_id: item.order_id,
        product_name: item.product_name || "",
        line_total: round(item.line_total),
      })),
      customers: asArray(customerRows).map((customer) => ({
        orders_count: round(customer.orders_count),
      })),
    };
  });