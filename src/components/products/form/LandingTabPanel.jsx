import { Link } from "@tanstack/react-router";
import { ArrowLeft, LayoutTemplate, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

// التبويب الثاني: يُفتح بعد الحفظ فقط، لأن صفحة الهبوط تحتاج منتجاً محفوظاً.
export default function LandingTabPanel({ productId, productName }) {
  if (!productId) {
    return (
      <div className="rounded-lg border border-dashed border-line-strong bg-card p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper-2 text-muted-foreground">
          <Lock className="h-5 w-5" strokeWidth={1.5} />
        </span>
        <p className="mt-3 text-[14px] font-semibold text-foreground">احفظ المنتج أولاً</p>
        <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
          صفحة الهبوط تُبنى فوق منتج محفوظ، لذلك يفتح هذا التبويب بعد «إنشاء منتج». احفظ الآن ثم عُد إلى هنا.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-foreground">
        <LayoutTemplate className="h-5 w-5" strokeWidth={1.6} />
      </span>
      <h2 className="mt-3 font-display text-[17px] font-semibold text-foreground">صفحة هبوط خاصة بهذا المنتج</h2>
      <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">
        صفحة مستقلة بعنوانها وصورها ونموذج طلبها، تُستخدم في الحملات الإعلانية بدل صفحة المنتج العادية. المنتج
        محفوظ، لذا يمكنك بناؤها الآن بأقسام جاهزة ومعاينة حية.
      </p>
      <Button asChild className="mt-4 h-9 gap-1.5">
        <Link to="/landing/$productId" params={{ productId }}>
          بناء صفحة الهبوط
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </Button>
      <p className="mt-2 text-[11px] text-muted-foreground">المنتج: {productName || "—"}</p>
    </div>
  );
}