export const CURRENCY = "DZD";

export const ORDER_STATUSES = [
  { value: "held", label: "معلّق (اشتباه)", tone: "bg-red-50 text-red-700 border-red-200" },
  { value: "new", label: "جديد", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "pending", label: "بانتظار التأكيد", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "confirmed", label: "مؤكد", tone: "bg-brand-50 text-brand-700 border-brand-200" },
  { value: "preparing", label: "قيد التحضير", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "shipped", label: "تم الإرسال", tone: "bg-sky-50 text-sky-700 border-sky-200" },
  { value: "in_transit", label: "في الطريق", tone: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  { value: "delivered", label: "تم التسليم", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "cancelled", label: "ملغى", tone: "bg-red-50 text-red-700 border-red-200" },
  { value: "refused", label: "مرفوض", tone: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "returned", label: "مرتجع", tone: "bg-orange-50 text-orange-700 border-orange-200" },
];

export const statusMeta = (value) =>
  ORDER_STATUSES.find((s) => s.value === value) ?? { value, label: value || "—", tone: "bg-muted text-muted-foreground border-border" };

export const STATUS_VALUES = ORDER_STATUSES.map((s) => s.value);

// Transitions that make business sense from the seller dashboard.
export const NEXT_STATUSES = {
  held: ["new", "pending", "cancelled"],
  new: ["pending", "confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "shipped", "cancelled"],
  preparing: ["shipped", "cancelled"],
  shipped: ["in_transit", "delivered", "returned"],
  in_transit: ["delivered", "refused", "returned"],
  delivered: ["returned"],
  cancelled: [],
  refused: [],
  returned: [],
};

export const PAYMENT_METHODS = [
  { value: "cod", label: "الدفع عند الاستلام" },
  { value: "online", label: "الدفع الإلكتروني (CIB / الذهبية)" },
  { value: "ccp", label: "تحويل بريدي (CCP)" },
  { value: "baridimob", label: "بريدي موب" },
  { value: "cash", label: "نقداً في المحل" },
];

export const paymentLabel = (value) =>
  PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value ?? "—";

export const PAYMENT_STATUSES = [
  { value: "unpaid", label: "بانتظار الدفع", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "paid", label: "مدفوع", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "refunded", label: "مسترجع", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "failed", label: "فشل الدفع", tone: "bg-red-50 text-red-700 border-red-200" },
];

export const paymentStatusMeta = (value) =>
  PAYMENT_STATUSES.find((s) => s.value === value) ??
  { value, label: value || "—", tone: "bg-muted text-muted-foreground border-border" };

export const EXPENSE_CATEGORIES = [
  { value: "ads", label: "إعلانات" },
  { value: "delivery", label: "توصيل" },
  { value: "product_cost", label: "تكلفة منتجات" },
  { value: "other", label: "مصاريف أخرى" },
];

export const expenseLabel = (value) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? "—";

export const MOVEMENT_TYPES = [
  { value: "in", label: "استلام بضاعة", tone: "bg-brand-50 text-brand-700" },
  { value: "out", label: "إخراج / بيع", tone: "bg-red-50 text-red-600" },
  { value: "adjustment", label: "تسوية جرد", tone: "bg-blue-50 text-blue-700" },
  { value: "reserve", label: "حجز طلب", tone: "bg-amber-50 text-amber-700" },
  { value: "release", label: "فك حجز", tone: "bg-slate-50 text-slate-600" },
  { value: "damaged", label: "تالف", tone: "bg-rose-50 text-rose-700" },
  { value: "return", label: "إرجاع", tone: "bg-purple-50 text-purple-700" },
  { value: "restore", label: "استرجاع مخزون", tone: "bg-emerald-50 text-emerald-700" },
  { value: "transfer", label: "تحويل مخزون", tone: "bg-sky-50 text-sky-700" },
];

export const movementLabel = (value) =>
  MOVEMENT_TYPES.find((t) => t.value === value)?.label ?? value ?? "—";

export const movementMeta = (value) =>
  MOVEMENT_TYPES.find((t) => t.value === value) ?? { value, label: value || "—", tone: "bg-muted text-muted-foreground" };

export const SHIPMENT_STATUSES = [
  { value: "draft", label: "مسودة", tone: "bg-muted text-muted-foreground" },
  { value: "pending", label: "بانتظار الإرسال", tone: "bg-slate-50 text-slate-600" },
  { value: "shipped", label: "تم الإرسال", tone: "bg-blue-50 text-blue-700" },
  { value: "in_transit", label: "في الطريق", tone: "bg-blue-50 text-blue-700" },
  { value: "out_for_delivery", label: "قيد التوزيع", tone: "bg-amber-50 text-amber-700" },
  { value: "delivered", label: "تم التسليم", tone: "bg-emerald-50 text-emerald-700" },
  { value: "returned", label: "مرتجع", tone: "bg-red-50 text-red-600" },
  { value: "refused", label: "مرفوض", tone: "bg-red-50 text-red-600" },
  { value: "cancelled", label: "ملغى", tone: "bg-muted text-muted-foreground" },
];

export const shipmentMeta = (value) =>
  SHIPMENT_STATUSES.find((s) => s.value === value) ?? { value, label: value || "—", tone: "bg-muted text-muted-foreground" };

export const DELIVERY_TYPES = [
  { value: "home", label: "توصيل للمنزل" },
  { value: "office", label: "استلام من المكتب" },
];

export const deliveryTypeLabel = (value) =>
  DELIVERY_TYPES.find((t) => t.value === value)?.label ?? value ?? "—";

export const LEDGER_CATEGORIES = [
  { value: "order_revenue", label: "إيراد طلب مسلّم", direction: "income" },
  { value: "delivery_collection", label: "تحصيل من شركة التوصيل", direction: "income" },
  { value: "refund", label: "استرجاع مبلغ", direction: "expense" },
  { value: "product_cost", label: "تكلفة منتجات", direction: "expense" },
  { value: "delivery_fee", label: "مصاريف توصيل", direction: "expense" },
  { value: "ads", label: "إعلانات", direction: "expense" },
  { value: "operating", label: "مصاريف تشغيل", direction: "expense" },
  { value: "other", label: "أخرى", direction: "expense" },
];

export const ledgerCategoryLabel = (value) =>
  LEDGER_CATEGORIES.find((c) => c.value === value)?.label ?? value ?? "—";

export const LEDGER_METHODS = [
  { value: "cash", label: "نقداً" },
  { value: "cod", label: "الدفع عند الاستلام" },
  { value: "ccp", label: "تحويل بريدي" },
  { value: "baridimob", label: "بريدي موب" },
  { value: "transfer", label: "تحويل بنكي" },
];

export const ledgerMethodLabel = (value) =>
  LEDGER_METHODS.find((m) => m.value === value)?.label ?? value ?? "—";

export const CUSTOMER_SEGMENTS = [
  { value: "all", label: "كل الزبائن" },
  { value: "vip", label: "VIP" },
  { value: "new", label: "زبائن جدد" },
  { value: "returning", label: "زبائن متكررون" },
  { value: "frequent", label: "زبائن دائمون" },
  { value: "high_value", label: "زبائن بقيمة عالية" },
  { value: "risk", label: "زبائن خطر" },
  { value: "cancelled", label: "لديهم طلبات ملغاة" },
  { value: "refused", label: "لديهم طلبات مرفوضة" },
];

// مساران مستقلان: التأكيد والتوصيل.
export const CONFIRMATION_STATUSES = [
  { value: "pending_confirmation", label: "بانتظار التأكيد", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "confirmed", label: "مؤكد", tone: "bg-brand-50 text-brand-700 border-brand-200" },
  { value: "rejected", label: "مرفوض", tone: "bg-red-50 text-red-700 border-red-200" },
  { value: "no_answer", label: "بلا جواب", tone: "bg-navy-100 text-navy-600 border-navy-200" },
];

export const DELIVERY_STATUSES = [
  { value: "not_shipped", label: "لم يُرسل", tone: "bg-navy-100 text-navy-600 border-navy-200" },
  { value: "shipped", label: "أُرسل", tone: "bg-sky-50 text-sky-700 border-sky-200" },
  { value: "in_transit", label: "في الطريق", tone: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  { value: "delivered", label: "سُلّم", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "returned", label: "مرتجع", tone: "bg-orange-50 text-orange-700 border-orange-200" },
  { value: "cancelled", label: "ملغى", tone: "bg-red-50 text-red-700 border-red-200" },
];

const fallbackMeta = (value) => ({ value, label: value || "—", tone: "bg-muted text-muted-foreground border-border" });

export const confirmationMeta = (value) =>
  CONFIRMATION_STATUSES.find((item) => item.value === value) ?? fallbackMeta(value);

export const deliveryMeta = (value) =>
  DELIVERY_STATUSES.find((item) => item.value === value) ?? fallbackMeta(value);

export const segmentLabel = (value) =>
  CUSTOMER_SEGMENTS.find((s) => s.value === value)?.label ?? "زبون";

export const PLAN_STATUS_LABELS = {
  trial: "تجربة مجانية",
  active: "نشط",
  pending: "بانتظار الدفع",
  expired: "منتهي",
  cancelled: "ملغى",
};

export const normalizePhone = (value) => String(value || "").replace(/\D/g, "").slice(-9);

export const formatMoney = (value) => {
  const n = Number(value) || 0;
  return `${new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(n)} دج`;
};

export const formatNumber = (value) =>
  new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(Number(value) || 0);

/** Compact money for tight KPI cards: 1.2 مليون دج / 850 ألف دج. */
export const formatMoneyShort = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    return `${new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 1 }).format(n / 1_000_000)} مليون دج`;
  }
  if (abs >= 100_000) {
    return `${new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(n / 1_000)} ألف دج`;
  }
  return formatMoney(n);
};

export const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Africa/Algiers",
  }).format(d);
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-DZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Algiers",
  }).format(d);
};

export const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const downloadCsv = (filename, rows, headers) => {
  const escape = (cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(",")];
  rows.forEach((row) => lines.push(row.map(escape).join(",")));
  const blob = new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};