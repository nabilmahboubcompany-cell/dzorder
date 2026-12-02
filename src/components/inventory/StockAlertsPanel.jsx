import { AlertTriangle, BellRing, PackageX } from "lucide-react";
import { movementMeta, formatDateTime, formatNumber } from "@/lib/constants";
import { Panel, PanelHeader } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";

const keyOf = (productId, variantId) => `${productId}:${variantId || "base"}`;

/** صفوف التنبيه: نفس الرصيد والحد المستخدمين في جدول المخزون (لا تغيير لأي كمية). */
function alertRows(products) {
  const rows = [];
  products.forEach((product) => {
    if (product.track_inventory === false) return;
    if ((product.variants || []).length) {
      product.variants.forEach((variant) => {
        if (variant.track_inventory === false) return;
        const stock = Number(variant.stock_quantity) || 0;
        const threshold = Number(variant.threshold) || 0;
        if (stock > threshold) return;
        rows.push({
          key: keyOf(product.id, variant.id),
          product_id: product.id,
          variant_id: variant.id,
          name: `${product.name} — ${variant.label || "افتراضي"}`,
          stock,
          threshold,
        });
      });
      return;
    }
    const stock = Number(product.stock_quantity) || 0;
    const threshold = Number(product.threshold) || 0;
    if (stock > threshold) return;
    rows.push({
      key: keyOf(product.id, ""),
      product_id: product.id,
      variant_id: "",
      name: product.name,
      stock,
      threshold,
    });
  });
  return rows.sort((a, b) => a.stock - b.stock);
}

/** آخر حركة على الصنف نفسه: هي سبب الرصيد الحالي عندما تكون مسجّلة. */
function lastMovement(movements, row) {
  return (
    movements.find(
      (movement) =>
        movement.product_id === row.product_id && (movement.variant_id || "") === (row.variant_id || ""),
    ) || null
  );
}

function reasonText(row, movement) {
  if (row.stock <= 0) {
    return movement
      ? `نفد الرصيد: آخر حركة «${movementMeta(movement.type).label}» أنزلته من ${formatNumber(movement.stock_before)} إلى ${formatNumber(movement.stock_after)}.`
      : "نفد الرصيد، ولا توجد حركة مسجّلة — الرصيد أُدخل يدوياً.";
  }
  return movement
    ? `بلغ الحد الأدنى (${formatNumber(row.threshold)}): آخر حركة «${movementMeta(movement.type).label}» أنزلته من ${formatNumber(movement.stock_before)} إلى ${formatNumber(movement.stock_after)}.`
    : `بلغ الحد الأدنى (${formatNumber(row.threshold)}) دون حركة مسجّلة — الرصيد أُدخل يدوياً.`;
}

export default function StockAlertsPanel({ products = [], movements = [], alerts = [], tracking = true }) {
  const rows = alertRows(products);
  // رصيد كل صنف (لا أصناف التنبيه فقط) حتى تُقرأ حالة طلب الإشعار بدقة.
  const stockByKey = new Map();
  products.forEach((product) => {
    if ((product.variants || []).length) {
      product.variants.forEach((variant) => {
        stockByKey.set(keyOf(product.id, variant.id), Number(variant.stock_quantity) || 0);
      });
      return;
    }
    stockByKey.set(keyOf(product.id, ""), Number(product.stock_quantity) || 0);
  });
  const waitlist = alerts.reduce((acc, alert) => {
    const key = keyOf(alert.product_id, alert.variant_id);
    const row = acc.get(key) || {
      key,
      name: `${alert.product_name || "منتج"}${alert.variant_label ? ` — ${alert.variant_label}` : ""}`,
      phones: [],
      notified: 0,
      last_at: alert.created_date,
    };
    row.phones.push(alert.phone);
    if (alert.notified) row.notified += 1;
    acc.set(key, row);
    return acc;
  }, new Map());

  const waitlistRows = [...waitlist.values()].map((row) => ({
    ...row,
    // الرصيد الفعلي للصنف، وإن لم يكن ضمن تنبيهات الحد الأدنى نقرأه من المنتجات.
    available: stockByKey.has(row.key) ? stockByKey.get(row.key) : null, // null = الصنف غير موجود الآن
  }));

  return (
    <Panel className="mt-3 overflow-hidden">
      <PanelHeader
        title="تنبيهات المخزون"
        description="كل تنبيه مع سببه من سجل الحركات — بدون أي تغيير في كميات المنتجات"
        action={
          <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {formatNumber(rows.length)} صنف
          </span>
        }
      />

      {!tracking ? (
        <p className="border-b border-border bg-[#fbf0d9] px-4 py-2.5 text-[11.5px] text-[#8a5a14] sm:px-5">
          تتبع المخزون متوقف لهذا المتجر: التنبيهات لا تتحدّث حتى تُعيد تفعيل «العمل بالمخزون» أعلى الصفحة.
        </p>
      ) : null}

      <div className="divide-y divide-border">
        {rows.length === 0 ? (
          <p className="px-4 py-5 text-[13px] text-muted-foreground sm:px-5">
            لا توجد أصناف عند الحد الأدنى أو نافدة حالياً.
          </p>
        ) : (
          rows.slice(0, 12).map((row) => {
            const movement = lastMovement(movements, row);
            const out = row.stock <= 0;
            return (
              <div key={row.key} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span
                  className={cn(
                    "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full",
                    out ? "bg-[#fbe4df] text-[#b23a28]" : "bg-[#fbf0d9] text-[#8a5a14]",
                  )}
                >
                  {out ? <PackageX className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
                    <span className="num rounded-full bg-paper-2 px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                      الرصيد {formatNumber(row.stock)} / الحد {formatNumber(row.threshold)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                    {reasonText(row, movement)}
                  </p>
                  {movement ? (
                    <p className="text-[11px] text-muted-foreground/80">
                      {movement.order_number ? `طلب ${movement.order_number} — ` : ""}
                      {formatDateTime(movement.created_date)}
                      {movement.created_by_name ? ` — ${movement.created_by_name}` : ""}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-border bg-paper-2/40 px-4 py-3 sm:px-5">
        <div className="mb-2 flex items-center gap-2">
          <BellRing className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-[12.5px] font-semibold text-foreground">
            طلبات «أعلمني عند التوفر» ({formatNumber(alerts.length)})
          </p>
        </div>
        {waitlistRows.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">لا توجد طلبات إشعار من الزبائن.</p>
        ) : (
          <div className="space-y-1.5">
            {waitlistRows.slice(0, 8).map((row) => (
              <div key={row.key} className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 truncate text-[12px] text-foreground">{row.name}</p>
                <div className="flex items-center gap-2">
                  <span className="num text-[11px] text-muted-foreground">{formatNumber(row.phones.length)} زبون</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10.5px] font-medium",
                      row.available > 0 ? "chip-success" : "chip-warning",
                    )}
                  >
                    {row.available > 0 ? "متوفر الآن" : row.available === 0 ? "بانتظار الرصيد" : "الصنف غير متاح"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          الإبلاغ يدوي: النظام لا يرسل رسالة تلقائية لهذه الطلبات. أبلغ الزبائن من أرقامهم في صفحة المخزون أو عبر قناة
          متصلة.
        </p>
      </div>
    </Panel>
  );
}