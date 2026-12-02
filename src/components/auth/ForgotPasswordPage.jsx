import { ArrowLeft, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { requestReset } from "@/auth/postgresClient";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

export function ForgotPasswordPage() {
  const [returnTo, setReturnTo] = useState("/");
  useEffect(() => setReturnTo(safeReturnTo()), []);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await requestReset(email);
    } catch {
      // Same outcome either way.
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  return (
    <AuthLayout icon={Mail} title="استعادة كلمة المرور" subtitle="سنرسل لك رابطاً لإعادة التعيين">
      {sent ? (
        <p className="text-center text-sm text-foreground">إذا كان هناك حساب بهذا البريد، ستصلك رسالة تحتوي رابط إعادة تعيين كلمة المرور.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="forgot-email">البريد الإلكتروني</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="forgot-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
            </div>
          </div>
          <SubmitButton busy={busy} busyLabel="جارٍ الإرسال…">
            إرسال رابط الاستعادة
          </SubmitButton>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <AuthLink to="/login" returnTo={returnTo}>
          <ArrowLeft className="mr-1 inline h-3 w-3" aria-hidden="true" />
          رجوع لتسجيل الدخول
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
