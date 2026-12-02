import { Link, useRouter } from "@tanstack/react-router";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// حدود الخطأ لكل المسارات (defaultErrorComponent في router.jsx و errorComponent في __root).
// تعرض النص العربي ورسالة الخطأ نفسها وزر إعادة المحاولة، فلا يظهر بياض في أي مسار.
export function DefaultCatchBoundary({ error }) {
  const router = useRouter();
  const message =
    (error && (error.message || error.statusText)) ||
    (typeof error === "string" ? error : "") ||
    "تعذّر إكمال العملية. أعد المحاولة، وإن تكرر الخطأ حدّث الصفحة.";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-card text-danger">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="text-base font-semibold text-foreground">حدث خطأ غير متوقع</h1>
      <p className="max-w-md break-words text-[13px] leading-relaxed text-muted-foreground">{message}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={() => router.invalidate()}>
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          إعادة المحاولة
        </Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          إعادة تحميل
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/">الرئيسية</Link>
        </Button>
      </div>
    </div>
  );
}