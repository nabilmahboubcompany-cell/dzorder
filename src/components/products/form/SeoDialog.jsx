import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, X } from "lucide-react";
import { checkProductSlug } from "@/lib/product-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function SeoDialog({ open, onOpenChange, form, update, storeSlug, productId }) {
  const check = useServerFn(checkProductSlug);
  const [status, setStatus] = useState(null);
  const [checking, setChecking] = useState(false);

  const verify = async () => {
    if (!String(form.slug || "").trim()) {
      setStatus({ ok: false, text: "رابط المنتج مطلوب — لا يمكن تركه فارغاً" });
      return;
    }
    setChecking(true);
    try {
      const result = await check({ data: { slug: form.slug, product_id: productId || null } });
      setStatus(
        result.available
          ? { ok: true, text: "الرابط متاح" }
          : { ok: false, text: "هذا الرابط مستخدم لمنتج آخر — اختر رابطاً مختلفاً" },
      );
    } catch {
      setStatus({ ok: false, text: "تعذر التحقق من الرابط الآن" });
    } finally {
      setChecking(false);
    }
  };

  const preview = `/shop/${storeSlug || "store"}/${form.slug || "product-slug"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>الظهور في نتائج البحث</DialogTitle>
          <DialogDescription>عنوان ووصف ورابط المنتج — تُستخدم في محركات البحث والمشاركة.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">رابط المنتج (slug)</Label>
            <div className="flex gap-1.5">
              <Input
                dir="ltr"
                value={form.slug || ""}
                maxLength={100}
                onChange={(event) => {
                  update("slug", event.target.value.toLowerCase().replace(/\s+/g, "-"));
                  update("slug_touched", true);
                  setStatus(null);
                }}
                onBlur={verify}
                placeholder="nom-du-produit"
              />
              <Button type="button" variant="outline" className="h-9 shrink-0 px-3" onClick={verify} disabled={checking}>
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "تحقق"}
              </Button>
            </div>
            <p dir="ltr" className="truncate text-[10.5px] text-emerald-700">
              {preview}
            </p>
            {status ? (
              <p className={cn("flex items-center gap-1 text-[11px] font-medium", status.ok ? "text-emerald-600" : "text-destructive")}>
                {status.ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                {status.text}
              </p>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">الرابط فريد داخل متجرك ولا يمكن تركه فارغاً.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[12px]">عنوان الصفحة</Label>
              <span className="num text-[10.5px] text-muted-foreground">{String(form.seo_title || "").length}/70</span>
            </div>
            <Input
              value={form.seo_title || ""}
              maxLength={70}
              onChange={(event) => update("seo_title", event.target.value)}
              placeholder={form.name || "اسم المنتج"}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[12px]">وصف الصفحة</Label>
              <span className="num text-[10.5px] text-muted-foreground">{String(form.seo_description || "").length}/180</span>
            </div>
            <Textarea
              rows={3}
              value={form.seo_description || ""}
              maxLength={180}
              onChange={(event) => update("seo_description", event.target.value)}
              placeholder={form.short_description || "وصف قصير يظهر تحت العنوان في نتائج البحث"}
            />
          </div>

          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
            محركات البحث قد تعرض نصاً مختلفاً (من الوصف أو محتوى الصفحة) بدل العنوان الذي تكتبه هنا.
          </div>
        </div>

        <DialogFooter>
          <Button type="button" className="h-9" onClick={() => onOpenChange(false)}>
            تم
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}