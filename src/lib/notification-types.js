export const NOTIFICATION_CATEGORIES = [
  { value: "orders", label: "الطلبات", description: "طلبات جديدة وتأكيدها وإلغاؤها وتسليمها." },
  { value: "inventory", label: "المخزون", description: "انخفاض المخزون ونفاده." },
  { value: "customers", label: "الزبائن", description: "زبون جديد في متجرك." },
  { value: "subscription", label: "الاشتراك", description: "قرب انتهاء الاشتراك أو انتهاؤه." },
  { value: "payments", label: "المدفوعات", description: "استلام دفعة أو تأكيدها." },
  { value: "support", label: "الدعم", description: "ردود فريق الدعم على تذاكرك." },
  { value: "team", label: "الفريق", description: "دعوات الفريق وتغيير الصلاحيات." },
  { value: "platform", label: "النظام", description: "إعلانات المنصة وتنبيهاتها المهمة." },
];

export const NOTIFICATION_TYPES = {
  new_order: { label: "طلب جديد", category: "orders" },
  order_confirmed: { label: "تأكيد طلب", category: "orders" },
  order_cancelled: { label: "إلغاء طلب", category: "orders" },
  order_delivered: { label: "تسليم طلب", category: "orders" },
  low_stock: { label: "مخزون منخفض", category: "inventory" },
  out_of_stock: { label: "نفاد المخزون", category: "inventory" },
  new_customer: { label: "زبون جديد", category: "customers" },
  subscription_expiring: { label: "اشتراك ينتهي قريباً", category: "subscription" },
  subscription_expired: { label: "انتهاء الاشتراك", category: "subscription" },
  payment_verified: { label: "تأكيد دفعة", category: "payments" },
  support_reply: { label: "رد الدعم", category: "support" },
  team_invite: { label: "الفريق", category: "team" },
  announcement: { label: "إعلان", category: "platform" },
  order: { label: "طلب", category: "orders" },
  stock: { label: "مخزون", category: "inventory" },
  subscription: { label: "اشتراك", category: "subscription" },
  system: { label: "النظام", category: "platform" },
};

// Merchant notification matrix: one row per event, one column per channel.
export const NOTIFICATION_EVENTS = [
  { key: "new_order", label: "طلب جديد", type: "new_order" },
  { key: "order_confirmed", label: "تأكيد طلب", type: "order_confirmed" },
  { key: "order_shipped", label: "شحن طلب", type: "order" },
  { key: "order_delivered", label: "تسليم طلب", type: "order_delivered" },
  { key: "order_returned", label: "إرجاع أو رفض", type: "order_cancelled" },
  { key: "low_stock", label: "مخزون منخفض", type: "low_stock" },
  { key: "out_of_stock", label: "نفاد المخزون", type: "out_of_stock" },
  { key: "new_customer", label: "زبون جديد", type: "new_customer" },
  { key: "abandoned_cart", label: "سلة متروكة", type: "order" },
  { key: "payment_received", label: "استلام دفعة", type: "payment_verified" },
  { key: "subscription_expiring", label: "قرب انتهاء الاشتراك", type: "subscription_expiring" },
];

export const NOTIFICATION_CHANNELS = [
  { key: "in_app", label: "داخل المنصة" },
  { key: "whatsapp", label: "واتساب" },
  { key: "email", label: "بريد" },
];

export const DEFAULT_NOTIFICATION_RULES = NOTIFICATION_EVENTS.map((event) => ({
  event: event.key,
  in_app: true,
  whatsapp: false,
  email: ["new_order", "order_confirmed", "order_delivered"].includes(event.key),
}));

export const notificationMeta = (type) =>
  NOTIFICATION_TYPES[type] || { label: "عام", category: "platform" };

export const notificationCategory = (type) => notificationMeta(type).category;

export const categoryLabel = (value) =>
  NOTIFICATION_CATEGORIES.find((category) => category.value === value)?.label ?? "عام";

export const typesForCategory = (category) =>
  Object.entries(NOTIFICATION_TYPES)
    .filter(([, meta]) => meta.category === category)
    .map(([type]) => type);

export const categoryTone = {
  orders: "bg-brand-50 text-brand-700 border-brand-200",
  inventory: "bg-amber-50 text-amber-700 border-amber-200",
  customers: "bg-blue-50 text-blue-700 border-blue-200",
  subscription: "bg-purple-50 text-purple-700 border-purple-200",
  payments: "bg-emerald-50 text-emerald-700 border-emerald-200",
  support: "bg-sky-50 text-sky-700 border-sky-200",
  team: "bg-indigo-50 text-indigo-700 border-indigo-200",
  platform: "bg-slate-100 text-slate-600 border-slate-200",
};