export const TICKET_CATEGORIES = [
  { value: "technical", label: "مشكلة تقنية" },
  { value: "orders", label: "مشكلة في الطلبات" },
  { value: "payment", label: "مشكلة في الدفع" },
  { value: "subscription", label: "مشكلة في الاشتراك" },
  { value: "delivery", label: "مشكلة في التوصيل" },
  { value: "account", label: "مشكلة في الحساب" },
  { value: "other", label: "أخرى" },
];

export const TICKET_STATUSES = [
  { value: "open", label: "مفتوحة", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "in_progress", label: "قيد المعالجة", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "waiting_seller", label: "بانتظار ردك", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "resolved", label: "تم الحل", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "closed", label: "مغلقة", tone: "bg-slate-100 text-slate-600 border-slate-200" },
];

export const ticketStatusMeta = (value) =>
  TICKET_STATUSES.find((status) => status.value === value) || TICKET_STATUSES[0];

export const ticketCategoryMeta = (value) =>
  TICKET_CATEGORIES.find((category) => category.value === value) || TICKET_CATEGORIES[6];

export const OPEN_TICKET_STATUSES = ["open", "in_progress", "waiting_seller"];