import { formatDateTime, formatMoney, paymentLabel } from "@/lib/constants";

export function OrderPrintSlip({ store, order, items }) {
  return (
    <div className="hidden print:block print:p-6">
      <div className="mb-6 flex items-start justify-between border-b-2 border-black pb-4">
        <div>
          <p className="text-xl font-bold">{store?.name}</p>
          <p className="text-sm">{store?.phone}</p>
          <p className="text-sm">{store?.wilaya_name} {store?.address}</p>
        </div>
        <div className="text-left">
          <p className="text-lg font-bold">وصل توصيل</p>
          <p className="text-sm">{order.order_number}</p>
          <p className="text-sm">{formatDateTime(order.created_date)}</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="font-bold">الزبون</p>
          <p>{order.customer_name}</p>
          <p dir="ltr">{order.phone}</p>
          {order.secondary_phone ? <p dir="ltr">{order.secondary_phone}</p> : null}
        </div>
        <div>
          <p className="font-bold">العنوان</p>
          <p>{order.wilaya_name} — {order.municipality}</p>
          <p>{order.address}</p>
        </div>
      </div>

      <table className="mb-4 w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-black">
            <th className="py-1.5 text-right">المنتج</th>
            <th className="py-1.5 text-right">الخيار</th>
            <th className="py-1.5 text-right">الكمية</th>
            <th className="py-1.5 text-right">المجموع</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-gray-300">
              <td className="py-1.5">{item.product_name}</td>
              <td className="py-1.5">{item.variant_label || "—"}</td>
              <td className="py-1.5">{item.quantity}</td>
              <td className="py-1.5">{formatMoney(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span>المجموع الفرعي</span><span>{formatMoney(order.subtotal)}</span></div>
        <div className="flex justify-between"><span>التوصيل</span><span>{formatMoney(order.delivery_fee)}</span></div>
        <div className="flex justify-between border-t border-black pt-1 text-base font-bold">
          <span>المبلغ المستحق عند الاستلام</span>
          <span>{formatMoney(order.total)}</span>
        </div>
      </div>

      <p className="mt-6 text-xs">رقم التتبع: {order.tracking_number || "—"} — طريقة الدفع: {paymentLabel(order.payment_method)}</p>
      <p className="mt-8 border-t border-dashed border-black pt-4 text-center text-xs">شكراً لتعاملكم معنا</p>
    </div>
  );
}