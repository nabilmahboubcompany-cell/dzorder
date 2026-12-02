import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { resolveStoreAccess } from "@/lib/team-access";

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const round = (value) => Math.round(Number(value) || 0);

const OPEN_STATUSES = ["new", "pending", "confirmed", "preparing", "shipped", "in_transit"];

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ question: z.string().min(2).max(600) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const db = base44.asServiceRole.entities;
    const access = await resolveStoreAccess(base44, context.user);
    const store = access.store;
    if (!store) throw new Error("لا يوجد متجر مرتبط بحسابك");

    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const threshold = round(store.low_stock_threshold ?? 5);

    const [orderPage, productPage, supplierCount, openPurchasePage, expensePage] = await Promise.all([
      db.Order.filter({ store_id: store.id, created_date: { $gte: since } }, { sort: "-created_date", limit: 300 }),
      db.Product.filter({ store_id: store.id }, { limit: 200 }),
      db.Supplier.count({ store_id: store.id }),
      db.PurchaseOrder.filter({ store_id: store.id, status: { $in: ["draft", "ordered"] } }, { limit: 50 }),
      db.Expense.filter({ store_id: store.id, expense_date: { $gte: since.slice(0, 10) } }, { limit: 200 }),
    ]);

    const orders = asArray(orderPage);
    const products = asArray(productPage);

    const byStatus = orders.reduce((acc, order) => {
      const key = order.status || "new";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const delivered = orders.filter((order) => order.status === "delivered");
    const deliveredRevenue = delivered.reduce((sum, order) => sum + round(order.total), 0);
    const openValue = orders
      .filter((order) => OPEN_STATUSES.includes(order.status))
      .reduce((sum, order) => sum + round(order.total), 0);
    const expensesTotal = asArray(expensePage).reduce((sum, expense) => sum + round(expense.amount), 0);

    const topProducts = [...products]
      .sort((a, b) => round(b.sold_count) - round(a.sold_count))
      .slice(0, 5)
      .map((product) => ({ name: product.name, sold: round(product.sold_count), price: round(product.price) }));

    const lowStock = products
      .filter((product) => product.is_active !== false && round(product.stock_quantity) <= threshold)
      .sort((a, b) => round(a.stock_quantity) - round(b.stock_quantity))
      .slice(0, 8)
      .map((product) => ({ name: product.name, stock: round(product.stock_quantity) }));

    const snapshot = {
      store: store.name,
      currency: store.currency || "DZD",
      period: "آخر 30 يوماً",
      orders_total: orders.length,
      orders_by_status: byStatus,
      delivered_revenue: deliveredRevenue,
      open_orders_value: openValue,
      expenses_total: expensesTotal,
      average_order_value: orders.length ? Math.round((deliveredRevenue + openValue) / orders.length) : 0,
      top_products: topProducts,
      low_stock: lowStock,
      low_stock_threshold: threshold,
      suppliers: supplierCount,
      open_purchase_orders: asArray(openPurchasePage).length,
      products_count: products.length,
    };

    const prompt = `أنت «مساعد DzOrder»، مساعد تشغيلي داخل لوحة تحكم بائع جزائري يعمل بالدفع عند الاستلام.
مهمتك الإجابة عن سؤال صاحب المتجر اعتماداً فقط على بيانات المتجر المرفقة.

بيانات المتجر (JSON):
${JSON.stringify(snapshot)}

سؤال صاحب المتجر:
"""${data.question}"""

قواعد الإجابة:
- اكتب بالعربية الفصحى المبسطة، بنبرة عملية ومباشرة، بلا مقدمات ولا تحيات.
- استند فقط إلى الأرقام الواردة في البيانات. لا تخترع أرقاماً أو منتجات.
- إن كانت البيانات لا تكفي للإجابة، قل ذلك بصراحة واذكر أين يجدها في المنصة (الطلبات، المخزون، المالية، الموردون، الإحصائيات).
- اقترح خطوة عملية واحدة قابلة للتنفيذ في نهاية الإجابة.
- لا تتجاوز 130 كلمة، ويمكنك استعمال نقاط قصيرة بعلامة «•».
- لا تستعمل جداول أو رموز ماركداون.`;

    const answer = await base44.asServiceRole.integrations.Core.InvokeLLM({ prompt });

    return { answer: String(answer || "").trim() };
  });