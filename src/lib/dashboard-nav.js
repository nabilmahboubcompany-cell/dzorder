import {
  LayoutDashboard,
  PanelsTopLeft,
  ShoppingBag,
  Package,
  Users,
  Boxes,
  Truck,
  Wallet,
  BarChart3,
  Store,
  Bell,
  Settings,
  CreditCard,
  LifeBuoy,
  UsersRound,
  Upload,
  Palette,
  ClipboardCheck,
  LayoutTemplate,
  Ticket,
  MessageSquareQuote,
  ShoppingCart,
  Webhook,
  Megaphone,
  Plug,
  FlaskConical,
  ShieldAlert,
  Send,
  Zap,
  Search,
  Factory,
  ClipboardList,
  Sparkles,
  GitBranch,
  TrendingUp,
  Coins,
  Calculator,
  RefreshCw,
  Banknote,
  Puzzle,
  ScanBarcode,
  Receipt,
} from "lucide-react";

/**
 * مجموعات القائمة الست المعتمدة: العمليات، المتجر، النمو، المال، التحليلات، الإعدادات.
 * كل عنصر يحتفظ بصلاحيته وميزته كما كانت.
 */
export const NAV_GROUPS = [
  {
    label: "العمليات",
    items: [
      { to: "/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
      { to: "/my-day", label: "عملي اليوم", icon: ClipboardList },
      { to: "/orders", label: "الطلبات", icon: ShoppingBag, permission: "orders.read" },
      { to: "/orders/confirm", label: "تأكيد الطلبيات", icon: ClipboardCheck, permissions: ["orders.read", "orders.write"] },
      { to: "/orders/intervention", label: "طابور التدخل", icon: ShieldAlert, permission: "orders.read" },
      { to: "/delivery", label: "التوصيل", icon: Truck, permission: "delivery.read" },
      { to: "/pos", label: "نقطة البيع", icon: Receipt, permissions: ["orders.write", "products.read"] },
      { to: "/scanner", label: "الماسح الضوئي", icon: ScanBarcode, permission: "products.read" },
      { to: "/barcodes", label: "أكواد الباركود", icon: ScanBarcode, permission: "products.write" },
      { to: "/abandoned-carts", label: "السلات المتروكة", icon: ShoppingCart, permission: "orders.read", feature: "abandoned" },
      { to: "/customers", label: "الزبائن", icon: Users, permission: "customers.read" },
      { to: "/team/performance", label: "أداء المؤكدين", icon: BarChart3, permission: "orders.read" },
    ],
  },
  {
    label: "المتجر",
    items: [
      { to: "/store", label: "متجري", icon: Store, permission: "store.manage" },
      { to: "/products", label: "المنتجات", icon: Package, permission: "products.read" },
      { to: "/inventory", label: "المخزون", icon: Boxes, permission: "inventory.read" },
      { to: "/inventory/counts", label: "الجرد", icon: ClipboardList, permission: "inventory.read" },
      { to: "/suppliers", label: "الموردون", icon: Factory, permission: "inventory.read" },
      { to: "/purchases", label: "أوامر الشراء", icon: ClipboardList, permission: "inventory.read" },
      { to: "/landing", label: "صفحات الهبوط", icon: LayoutTemplate, permission: "products.read", feature: "landing" },
      { to: "/store-templates", label: "قوالب جاهزة", icon: LayoutTemplate, permission: "store.manage", feature: "themes" },
      { to: "/studio", label: "محرر الصفحات", icon: PanelsTopLeft, permission: "store.manage", feature: "themes" },
      { to: "/theme", label: "مظهر المتجر", icon: Palette, permission: "store.manage", feature: "themes" },
      { to: "/page-templates", label: "قوالب الصفحات", icon: LayoutTemplate, permission: "store.manage", feature: "themes" },
      { to: "/thank-you", label: "صفحة الشكر", icon: ClipboardCheck, permission: "store.manage" },
      { to: "/apps", label: "التطبيقات", icon: Puzzle, permission: "store.manage" },
      { to: "/integrations", label: "التكاملات", icon: Webhook, permission: "store.manage" },
      { to: "/team", label: "الفريق", icon: UsersRound, permission: "team.read", feature: "team" },
    ],
  },
  {
    label: "النمو",
    items: [
      { to: "/marketing", label: "مركز التسويق", icon: Send, permission: "store.manage" },
      { to: "/automations", label: "أتمتة الرسائل", icon: Zap, permission: "store.manage" },
      { to: "/funnels", label: "مسارات التحويل", icon: GitBranch, permission: "store.manage" },
      { to: "/experiments", label: "اختبارات A/B", icon: FlaskConical, permission: "store.manage" },
      { to: "/ads", label: "الإعلانات والربح", icon: Megaphone, permission: "finance.read" },
      { to: "/channels", label: "قنوات البيع", icon: Plug, permission: "store.manage" },
      { to: "/risk", label: "حماية الطلبات", icon: ShieldAlert, permission: "orders.read" },
      { to: "/seo", label: "SEO المتجر", icon: Search, permission: "products.read" },
      { to: "/assistant", label: "المساعد الذكي", icon: Sparkles, permission: "orders.read" },
      { to: "/reviews", label: "التقييمات", icon: MessageSquareQuote, permission: "products.write", feature: "reviews" },
      { to: "/coupons", label: "كوبونات الخصم", icon: Ticket, permission: "products.write", feature: "coupons" },
      { to: "/import", label: "استيراد البيانات", icon: Upload, permission: "imports.write", feature: "imports" },
    ],
  },
  {
    label: "المال",
    items: [
      { to: "/finance", label: "المالية", icon: Wallet, permission: "finance.read" },
      { to: "/wallets", label: "المحافظ والمدفوعات", icon: Banknote, permission: "finance.read" },
      { to: "/profit", label: "الربح الصافي", icon: TrendingUp, permission: "finance.read" },
      { to: "/costs", label: "التكاليف", icon: Coins, permission: "finance.read" },
      { to: "/fx", label: "أسعار الصرف", icon: RefreshCw, permission: "finance.read" },
      { to: "/product-study", label: "دراسة منتج", icon: Calculator, permission: "finance.read" },
    ],
  },
  {
    label: "التحليلات",
    items: [{ to: "/stats", label: "الإحصائيات", icon: BarChart3, permission: "orders.read" }],
  },
  {
    label: "الإعدادات",
    items: [
      { to: "/settings", label: "الإعدادات", icon: Settings, permission: "store.manage" },
      { to: "/billing", label: "الاشتراك والفواتير", icon: CreditCard, permission: "store.manage" },
      { to: "/support", label: "الدعم", icon: LifeBuoy },
      { to: "/notifications", label: "الإشعارات", icon: Bell },
    ],
  },
];

/** التنقل السفلي على الهاتف: خمسة عناصر ثابتة، آخرها يفتح الدرج الجانبي. */
export const MOBILE_TABS = [
  { to: "/dashboard", label: "الرئيسية", icon: LayoutDashboard },
  { to: "/orders", label: "الطلبات", icon: ShoppingBag, permission: "orders.read" },
  { to: "/products", label: "المنتجات", icon: Package, permission: "products.read" },
  { to: "/finance", label: "المال", icon: Wallet, permission: "finance.read" },
];

/** Shared permission/feature filter for navigation entries. */
export function canSeeNavItem(item, { permissions = [], features } = {}) {
  const hasAll = (list) => permissions.includes("*") || list.every((permission) => permissions.includes(permission));
  if (item.permission && !hasAll([item.permission])) return false;
  if (item.permissions && !hasAll(item.permissions)) return false;
  if (item.feature && Array.isArray(features) && !features.includes(item.feature)) return false;
  return true;
}

export function isActivePath(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`);
}