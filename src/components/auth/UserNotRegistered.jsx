import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { AuthLayout } from "./AuthLayout";

// Signed in to Base44, but not a user of this app (invite-only apps).
export function UserNotRegistered() {
  const { logout } = useAuth();
  return (
    <AuthLayout icon={UserX} title="لا تملك صلاحية الوصول" subtitle="حسابك غير مسجل في هذه المنصة.">
      <p className="mb-6 text-center text-sm text-foreground">اطلب دعوة من إدارة المنصة، أو سجّل الدخول بحساب آخر.</p>
      <Button variant="outline" className="h-12 w-full font-medium" onClick={logout}>
        تسجيل الخروج
      </Button>
    </AuthLayout>
  );
}