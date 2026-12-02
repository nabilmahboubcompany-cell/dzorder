// Resolves which store a signed-in user may act on and with which permissions.
// Pure helpers only (no secrets, no request APIs) so server functions can import
// it; every caller passes the Base44 client in.
const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export const PERMISSIONS = {
  ordersRead: "orders.read",
  ordersWrite: "orders.write",
  customersRead: "customers.read",
  customersWrite: "customers.write",
  productsRead: "products.read",
  productsWrite: "products.write",
  inventoryRead: "inventory.read",
  inventoryWrite: "inventory.write",
  deliveryRead: "delivery.read",
  deliveryWrite: "delivery.write",
  financeRead: "finance.read",
  financeWrite: "finance.write",
  importsWrite: "imports.write",
  teamRead: "team.read",
  teamManage: "team.manage",
  storeManage: "store.manage",
};

const MANAGER = [
  "orders.read", "orders.write",
  "customers.read", "customers.write",
  "products.read", "products.write",
  "inventory.read", "inventory.write",
  "delivery.read", "delivery.write",
  "finance.read", "imports.write", "team.read",
];

export const ROLE_DEFINITIONS = {
  owner: { label: "المالك", description: "صلاحية كاملة على المتجر والفريق والمالية.", permissions: ["*"] },
  manager: {
    label: "مدير المتجر",
    description: "يدير الطلبات والمنتجات والزبائن والمخزون والتوصيل، ويطّلع على المالية دون تعديلها.",
    permissions: MANAGER,
  },
  confirm_agent: {
    label: "مؤكد طلبات",
    description: "يتصل بالزبائن ويؤكد الطلبات أو يرفضها، ويطّلع على المنتجات للتأكيد.",
    permissions: ["orders.read", "orders.write", "customers.read", "products.read", "delivery.read"],
  },
  delivery_agent: {
    label: "مسؤول توصيل",
    description: "يدير الشحنات والشركات والأسعار ويحدّث مسار التوصيل فقط.",
    permissions: ["delivery.read", "delivery.write", "orders.read", "orders.write", "customers.read"],
  },
  accountant: {
    label: "محاسب",
    description: "يدير القيود والمصاريف والمدفوعات ويطّلع على الطلبات دون تعديلها.",
    permissions: ["finance.read", "finance.write", "orders.read", "customers.read"],
  },
  marketer: {
    label: "مسوّق",
    description: "يقرأ الطلبات والزبائن والمنتجات لبناء الحملات والتحليلات، دون تعديل مالي.",
    permissions: ["orders.read", "customers.read", "products.read"],
  },
  order_operator: {
    label: "مشغّل الطلبات",
    description: "يطّلع على الطلبات المسموح بها ويحدّث حالتها ويتواصل مع الزبائن.",
    permissions: ["orders.read", "orders.write", "customers.read", "products.read", "inventory.read", "delivery.read"],
  },
  inventory_manager: {
    label: "مسؤول المخزون",
    description: "يدير المنتجات والمخزون ويسجّل التسويات ويطّلع على تقارير المخزون.",
    permissions: ["products.read", "products.write", "inventory.read", "inventory.write", "orders.read", "delivery.read"],
  },
  finance_viewer: {
    label: "مطّلع مالي",
    description: "يقرأ التقارير المالية فقط، دون تعديل أي قيد أو عملية دفع.",
    permissions: ["finance.read", "orders.read"],
  },
};

export const TEAM_DEPARTMENTS = [
  { value: "orders_confirmation", label: "فريق تأكيد الطلبات" },
  { value: "orders_followup", label: "فريق متابعة الطلبات" },
  { value: "shipment_followup", label: "فريق متابعة التوصيل" },
  { value: "inventory", label: "فريق المخزون" },
  { value: "catalog", label: "فريق المنتجات والكتالوج" },
  { value: "finance", label: "الفريق المالي" },
  { value: "management", label: "الإدارة والتشغيل" },
];

export const TEAM_ROLE_VALUES = [
  "manager",
  "confirm_agent",
  "delivery_agent",
  "accountant",
  "marketer",
  "order_operator",
  "inventory_manager",
  "finance_viewer",
];

export const TEAM_ROLE_OPTIONS = TEAM_ROLE_VALUES.map((value) => ({
  value,
  ...ROLE_DEFINITIONS[value],
}));

// Permissions an owner may grant beyond a role's defaults. Team administration
// and store identity remain owner-only; financial write access is explicitly assignable.
export const ASSIGNABLE_PERMISSIONS = [
  "orders.read", "orders.write",
  "customers.read", "customers.write",
  "products.read", "products.write",
  "inventory.read", "inventory.write",
  "delivery.read", "delivery.write",
  "finance.read", "finance.write", "imports.write", "team.read",
];

export const PERMISSION_LABELS = {
  "orders.read": "عرض الطلبات",
  "orders.write": "إدارة الطلبات وتغيير حالتها",
  "customers.read": "عرض الزبائن",
  "customers.write": "إدارة الزبائن",
  "products.read": "عرض المنتجات",
  "products.write": "إدارة المنتجات",
  "inventory.read": "عرض المخزون",
  "inventory.write": "تعديل المخزون",
  "delivery.read": "عرض التوصيل",
  "delivery.write": "إدارة الشحنات",
  "finance.read": "عرض التقارير المالية",
  "finance.write": "إدارة القيود المالية والمصاريف",
  "imports.write": "استيراد البيانات",
  "team.read": "عرض الفريق",
  "team.manage": "إدارة الفريق",
  "store.manage": "إدارة المتجر ومظهره",
};

export const permissionsFor = (role) => [...(ROLE_DEFINITIONS[role]?.permissions ?? [])];

export const sanitizePermissions = (list) =>
  (Array.isArray(list) ? list : []).filter((key) => ASSIGNABLE_PERMISSIONS.includes(key));

export const hasPermission = (access, key) => {
  if (!access?.permissions) return false;
  if (access.permissions.includes("*")) return true;
  return access.permissions.includes(key);
};

export function requirePermission(access, key) {
  if (hasPermission(access, key)) return;
  throw Object.assign(new Error("لا تملك صلاحية تنفيذ هذا الإجراء"), { status: 403, code: "FORBIDDEN" });
}

const storeIdOf = (user) => user?.store_id || user?.data?.store_id || "";

// The owner is resolved first (store.created_by_id). Otherwise an active team
// member is matched by email; on first sign-in the member record and the
// user's store_id are linked so entity rules allow access to that store only.
export async function resolveStoreAccess(base44, user) {
  const db = base44.asServiceRole.entities;
  const empty = { store: null, member: null, role: null, isOwner: false, permissions: [], suspended: false };
  if (!user?.id) return empty;

  const owned = asArray(await db.Store.filter({ created_by_id: user.id }, { limit: 1 }))[0];
  if (owned) {
    return { store: owned, member: null, role: "owner", isOwner: true, permissions: ["*"], suspended: false };
  }

  const email = String(user.email || "").toLowerCase();
  if (!email) return empty;

  const memberRows = asArray(await db.TeamMember.filter({ email }, { limit: 5 }));
  const member = memberRows[0];
  if (!member) return empty;

  const store = await db.Store.get(member.store_id).catch(() => null);
  if (!store) return empty;

  if (member.status === "suspended") {
    if (storeIdOf(user)) await db.User.update(user.id, { store_id: "" }).catch(() => {});
    return { store: null, member, role: member.role, isOwner: false, permissions: [], suspended: true };
  }

  if (member.user_id !== user.id || member.status !== "active") {
    await db.TeamMember.update(member.id, {
      user_id: user.id,
      status: "active",
      joined_at: member.joined_at || new Date().toISOString(),
    }).catch(() => {});
  }
  if (storeIdOf(user) !== store.id) {
    await db.User.update(user.id, { store_id: store.id }).catch(() => {});
  }

  const hasCustomPermissions = member.permissions_customized === true || (Array.isArray(member.permissions) && member.permissions.length > 0);
  const permissions = hasCustomPermissions ? sanitizePermissions(member.permissions) : permissionsFor(member.role);
  return { store, member, role: member.role, isOwner: false, permissions, suspended: false };
}

export async function getSubscriptionContext(base44, store) {
  if (!store?.id) return { subscription: null, plan: null };
  const subs = asArray(await base44.asServiceRole.entities.SellerSubscription.filter({ store_id: store.id }, { limit: 1 }));
  const subscription = subs[0] ?? null;
  let plan = null;
  if (subscription?.plan_id) {
    plan = await base44.asServiceRole.entities.SubscriptionPlan.get(subscription.plan_id).catch(() => null);
  }
  return { subscription, plan };
}

export const isBusinessSubscription = (subscription, plan) =>
  plan?.slug === "business" && ["active", "trial"].includes(subscription?.status || "");