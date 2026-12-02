import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";

/** أي خطأ داخل مسار إداري يظهر هنا داخل الإطار، لا كشاشة بيضاء. */
export function AdminRouteError({ error, reset }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" strokeWidth={1.6} />
      </span>
      <h1 className="mt-4 text-[16px] font-semibold text-foreground">تعذر عرض هذه الصفحة</h1>
      <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">
        حدث خطأ غير متوقع في هذا القسم. أعد المحاولة، وإن تكرر الخطأ ارجع إلى النظرة العامة.
      </p>
      {error?.message ? (
        <p className="mt-2 max-w-md break-words rounded-md bg-paper-2 px-3 py-2 text-[12px] text-muted-foreground" dir="ltr">
          {error.message}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => (reset ? reset() : window.location.reload())}
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          إعادة المحاولة
        </button>
        <Link
          to="/admin"
          className="inline-flex h-9 items-center rounded-md border border-border px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-paper-2"
        >
          النظرة العامة
        </Link>
      </div>
    </div>
  );
}