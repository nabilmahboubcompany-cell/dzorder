import { Lock, LogIn, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { me, isAuthenticated, signIn, signOut } from "@/auth/postgresClient";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { postAuthDestination, safeReturnTo } from "@/lib/authReturnTo";

// علم تحويل واحد لكل تحميل، يمنع تكرار التحويل التلقائي عند جلسة فاسدة.
const REDIRECT_FLAG = "postAuthRedirectOnce";

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  // يُقرأ بعد التركيب: الخادم لا sees ?returnTo=، وقراءته أثناء أول رسم تجعل
  // ترميز العميل مختلفاً عن ترميز الخادم.
  const [returnTo, setReturnTo] = useState("/");
  useEffect(() => setReturnTo(safeReturnTo()), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // من مسجّل بالفعل وفتح /login: لا نعرض النموذج، بل نرسله إلى وجهته.
  // الفحص بـme() لا بوجود التوكن: توكن منتهٍ يجعل الحارس يعيد إلى /login،
  // والفحص بالتوكن وحده يعيد إلى اللوحة، فتتكوّن حلقة تحديث.
  useEffect(() => {
    let alive = true;
    (async () => {
      // تحويل تلقائي واحد لكل تحميل — شبكة أمان ثانية ضد الحلقة.
      let alreadyRedirected = false;
      try {
        alreadyRedirected = window.sessionStorage.getItem(REDIRECT_FLAG) === "1";
      } catch {
        alreadyRedirected = false;
      }
      if (alreadyRedirected) {
        if (alive) setSessionChecked(true);
        return;
      }
      try {
        const user = await me();
        if (!alive) return;
        if (!user) {
          setSessionChecked(true);
          return;
        }
        const dest = await postAuthDestination(safeReturnTo());
        if (!alive) return;
        try {
          window.sessionStorage.setItem(REDIRECT_FLAG, "1");
        } catch {
          // التخزين محجوب: نكمل بالتحويل الوحيد.
        }
        window.location.replace(dest);
      } catch (err) {
        if (!alive) return;
        // 401/403: جلسة منتهية أو مرفوضة — نمسحها ونعرض النموذج بلا تحويل.
        if (err?.status === 401 || err?.status === 403) {
          try {
            await signOut();
          } catch {
            // لا توكن مخزّن أصلاً.
          }
        }
        setSessionChecked(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      try {
        window.sessionStorage.removeItem(REDIRECT_FLAG);
      } catch {
        // التخزين محجوب: لا شيء يُمسح.
      }
      const dest = await postAuthDestination(returnTo);
      window.location.assign(dest && dest.startsWith("/") ? dest : "/dashboard");
    } catch (err) {
      setError(err.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة");
      setBusy(false);
    }
  }

  // التحقق من الجلسة القائمة قبل عرض النموذج (منع حلقة الدخول).
  if (!sessionChecked) {
    return (
      <AuthLayout icon={LogIn} title="تسجيل الدخول" subtitle="جارٍ التحقق من جلستك…">
        <div className="h-28 rounded-lg bg-paper-2 shimmer" />
      </AuthLayout>
    );
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  return (
    <AuthLayout icon={LogIn} title="تسجيل الدخول" subtitle="أدخل إلى حسابك في DzOrder">
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">البريد الإلكتروني</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">كلمة المرور</Label>
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              نسيت كلمة المرور؟
            </AuthLink>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="جارٍ الدخول…">
          دخول
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        ليس لديك حساب؟{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          أنشئ حساباً
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
