import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { AdminShell, AdminShellSkeleton } from "@/components/dashboard/AdminShell";
import { AdminRouteError } from "@/components/admin/AdminRouteError";

export const Route = createFileRoute("/_authed/admin")({
  component: AdminLayout,
  errorComponent: AdminRouteError,
});

function AdminLayout() {
  const { user, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  // من ليس إدارياً لا يرى صفحة فارغة ولا يُترك في /admin: إشعار عربي ثم لوحة متجره.
  useEffect(() => {
    if (isLoadingAuth || isAdmin) return;
    toast.error("هذه الصفحة لإدارة المنصة");
    navigate({ to: "/dashboard", replace: true });
  }, [isLoadingAuth, isAdmin, navigate]);

  if (isLoadingAuth || !isAdmin) return <AdminShellSkeleton />;

  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}