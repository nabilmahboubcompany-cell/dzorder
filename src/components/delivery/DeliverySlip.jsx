import Barcode from "@/components/delivery/Barcode";
import { formatDate, formatMoney, paymentLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function DeliverySlip({ store, order, shipment, items, layout = "a4" }) {
  const thermal = layout === "thermal";
  return (
    <article
      className={cn(
        "print-area mx-auto bg-white p-6 text-navy-900",
        thermal ? "slip-thermal w-[302px] border border-dashed border-navy-300 text-[12px]" : "w-full max-w-[210mm] border border-navy-200 text-[13px]",
      )}
      dir="rtl"
    >
      <header className="flex items-start justify-between gap-4 border-b border-navy-200 pb-3">
        <div className="flex items-center gap-3">
          {store?.logo_url ? (
            <img src={store.logo_url} alt={store.name} className="h-12 w-12 rounded-lg object-cover" />
          ) : (
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-black text-sm font-bold text-white">
              {(store?.name || "DZ").slice(0, 2)}
            </span>
          )}
          <div>
            <p className="font-display text-lg font-bold leading-tight">{store?.name || "المتجر"}</p>
            <p className="text-[11px] text-navy-500" dir="ltr">{store?.phone || ""}</p>
            {store?.address ? <p className="text-[11px] text-navy-500">{store.address}</p> : null}
          </div>
        </div>
        <div className="text-left">
          <p className="text-[11px] font-semibold text-navy-500">وصل تسليم</p>
          <p className="num text-base font-bold">{shipment?.order_number || order?.order_number}</p>
          <p className="text-[11px] text-navy-500">{formatDate(shipment?.created_date || order?.created_date)}</p>
        </div>
      </header>

      <section className="grid gap-3 border-b border-navy-200 py-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] font-bold text-navy-500">الزبون</p>
          <p className="font-semibold">{shipment?.customer_name || order?.customer_name}</p>
          <p className="num" dir="ltr">{shipment?.phone || order?.phone}</p>
          <p className="text-navy-600">
            {[shipment?.wilaya_name || order?.wilaya_name, shipment?.municipality || order?.municipality]
              .filter(Boolean)
              .join(" — ") || "—"}
          </p>
          <p className="text-navy-600">{shipment?.address || order?.address || "—"}</p>
        </div>
        <div className="text-left">
          <p className="mb-1 text-[11px] font-bold text-navy-500">التوصيل</p>
          <p>{shipment?.delivery_company_name || "—"}</p>
          <p className="num text-[11px]" dir="ltr">{shipment?.tracking_number || "—"}</p>
          <p className="text-navy-600">{shipment?.delivery_type === "office" ? "استلام من المكتب" : "توصيل للمنزل"}</p>
          <p className="text-navy-600">{paymentLabel(order?.payment_method || shipment?.payment_method)}</p>
        </div>
      </section>

      <table className="w-full border-collapse py-2 text-right">
        <thead>
          <tr className="border-b border-navy-200 text-[11px] text-navy-500">
            <th className="py-1.5 text-right font-semibold">المنتج</th>
            <th className="py-1.5 text-center font-semibold">الكمية</th>
            <th className="py-1.5 text-left font-semibold">السعر</th>
          </tr>
        </thead>
        <tbody>
          {(items || []).map((item) => (
            <tr key={item.id} className="border-b border-dashed border-navy-100">
              <td className="py-1.5">
                {item.product_name}
                {item.variant_label ? <span className="text-[11px] text-navy-500"> — {item.variant_label}</span> : null}
              </td>
              <td className="num py-1.5 text-center">{item.quantity}</td>
              <td className="num py-1.5 text-left">{formatMoney(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-2 space-y-1 border-t border-navy-200 pt-2">
        <div className="flex justify-between text-[12px]">
          <span className="text-navy-500">المجموع الفرعي</span>
          <span className="num">{formatMoney(order?.subtotal ?? 0)}</span>
        </div>
        <div className="flex justify-between text-[12px]">
          <span className="text-navy-500">سعر التوصيل</span>
          <span className="num">{formatMoney(order?.delivery_fee ?? shipment?.delivery_fee ?? 0)}</span>
        </div>
        <div className="flex justify-between border-t border-navy-200 pt-1 text-sm font-bold">
          <span>الإجمالي للتحصيل</span>
          <span className="num">{formatMoney(order?.total ?? shipment?.cod_amount ?? 0)}</span>
        </div>
      </section>

      {order?.notes ? <p className="mt-2 rounded bg-navy-50 p-2 text-[11px] text-navy-600">ملاحظة: {order.notes}</p> : null}

      <footer className="mt-3 flex items-end justify-between gap-3">
        <Barcode value={shipment?.order_number || order?.order_number} height={thermal ? 30 : 38} />
        <div className="text-[10px] leading-relaxed text-navy-500">
          <p>توقيع الزبون: ....................</p>
          <p>يُرجى التحقق من المنتج قبل الدفع.</p>
        </div>
      </footer>
    </article>
  );
}