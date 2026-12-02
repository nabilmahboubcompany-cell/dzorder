import { Link } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFound({ children }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-card text-muted-foreground">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="num font-display text-3xl font-bold leading-none text-foreground">404</p>
      <h1 className="text-base font-semibold text-foreground">الصفحة غير موجودة</h1>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {children ?? "الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت. تحقق من العنوان أو ابدأ من الصفحة الرئيسية."}
      </p>
      <Button asChild>
        <Link to="/">العودة إلى الرئيسية</Link>
      </Button>
    </div>
  );
}