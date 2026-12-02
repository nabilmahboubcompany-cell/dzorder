// Sends the merchant an email when a storefront order arrives.
// Runs on the server only, through the platform email integration.

const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));
const money = (value) => `${Math.round(Number(value) || 0).toLocaleString("fr-FR")} دج`;
const escape = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

const row = (label, value) =>
  value
    ? `<tr><td style="padding:6px 0;color:#64748b;font-size:13px">${escape(label)}</td><td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:600;text-align:left">${escape(value)}</td></tr>`
    : "";

export async function sendNewOrderEmail({ base44, store, order, items, origin }) {
  const db = base44.asServiceRole.entities;
  const owner = await db.User.get(store.created_by_id).catch(() => null);
  if (!owner?.email) return;

  const prefs = asArray(
    await db.NotificationPreference.filter({ store_id: store.id, created_by_id: store.created_by_id }, { limit: 1 }),
  )[0];
  // A merchant who never opened the notification settings still gets order
  // emails; only an explicit opt-out stops them.
  if (prefs && prefs.email_enabled === false) return;
  if ((prefs?.disabled_categories || []).includes("orders")) return;

  const lines = (items || [])
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a">
          ${escape(item.product_name)}${item.variant_label ? ` <span style="color:#94a3b8">(${escape(item.variant_label)})</span>` : ""}
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;text-align:center">×${item.quantity}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;text-align:left">${money(item.line_total)}</td>
      </tr>`,
    )
    .join("");

  const link = origin ? `${origin}/orders/${order.id}` : "";
  const button = link
    ? `<a href="${escape(link)}" style="display:inline-block;margin-top:18px;background:#0d9488;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:13px;font-weight:700">فتح الطلب في لوحة التحكم</a>`
    : "";

  const html = `<div dir="rtl" style="font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;background:#f8fafc;padding:24px">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px">
      <p style="margin:0;color:#0d9488;font-size:12px;font-weight:700">${escape(store.name)}</p>
      <h1 style="margin:6px 0 0;font-size:20px;color:#0f172a">طلب جديد ${escape(order.order_number)}</h1>
      <p style="margin:6px 0 0;color:#64748b;font-size:13px">وصل طلب جديد من متجرك بقيمة <strong style="color:#0f172a">${money(order.total)}</strong>.</p>

      <table style="width:100%;margin-top:16px;border-collapse:collapse">
        <tbody>
          ${row("الزبون", order.customer_name)}
          ${row("الهاتف", order.phone)}
          ${row("الولاية", order.wilaya_name || order.wilaya_code)}
          ${row("البلدية", order.municipality)}
          ${row("العنوان", order.address)}
          ${row("طريقة الدفع", order.payment_method === "online" ? "دفع إلكتروني" : "الدفع عند الاستلام")}
        </tbody>
      </table>

      <table style="width:100%;margin-top:16px;border-collapse:collapse">
        <thead>
          <tr>
            <th style="text-align:right;font-size:11px;color:#94a3b8;padding-bottom:6px">المنتج</th>
            <th style="text-align:center;font-size:11px;color:#94a3b8;padding-bottom:6px">الكمية</th>
            <th style="text-align:left;font-size:11px;color:#94a3b8;padding-bottom:6px">المبلغ</th>
          </tr>
        </thead>
        <tbody>${lines}</tbody>
      </table>

      <table style="width:100%;margin-top:12px;border-collapse:collapse">
        <tbody>
          ${row("التوصيل", money(order.delivery_fee))}
          ${row("الإجمالي", money(order.total))}
        </tbody>
      </table>

      ${button}
    </div>
  </div>`;

  await base44.asServiceRole.integrations.Core.SendEmail({
    to: owner.email,
    subject: `طلب جديد ${order.order_number} — ${money(order.total)}`,
    html,
    category: "transactional",
  });
}