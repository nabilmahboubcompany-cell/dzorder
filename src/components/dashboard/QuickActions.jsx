import { Link } from "@tanstack/react-router";
import { ClipboardCheck, Package, Plus, ScanBarcode, TrendingUp, Users } from "lucide-react";
import { Panel, PanelHeader } from "@/components/dashboard/ui";

const ACTIONS = [
  { to: "/orders/new", label: "تسجيل طلب", icon: Plus, permission: "orders.write" },
  { to: "/orders/confirm", label: "تأكيد الطلبات", icon: ClipboardCheck, permissions: ["orders.read", "orders.write"] },
  { to: "/products/new", label: "إضافة منتج", icon: Package, permission: "products.write" },
  { to: "/inventory", label: "مراجعة المخزون", icon: ScanBarcode, permission: "inventory.read" },
  { to: "/profit", label: "الربح الصافي", icon: TrendingUp, permission: "finance.read" },
  { to: "/team", label: "الفريق", icon: Users, permission: "team.read" },
];

/** إجراءات سريعة تظهر حسب صلاحية المستخدم فقط. */
export default function QuickActions({ permissions = [], className }) {
  const can = (list) => permissions.includes("*") || list.every((permission) => permissions.includes(permission));
  const visible = ACTIONS.filter((action) => can(action.permissions || [action.permission]));

  if (!visible.length) return null;

  return (
    <Panel className={className}>
      <PanelHeader title="إجراءات سريعة" description="الخطوات المتكررة في يومك" />
      <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
        {visible.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-paper-2"
          >
            <action.icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span className="truncate">{action.label}</span>
          </Link>
        ))}
      </div>
    </Panel>
  );
}