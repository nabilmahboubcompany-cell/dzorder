import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Package, Sparkles, Trash2 } from "lucide-react";
import { deleteDemoContent, getDemoState, seedDemoContent } from "@/lib/demo-fns";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// المحتوى التجريبي: منتجات وصفحة هبوط وصفحة شكر جاهزة، تُنسخ كبيانات حقيقية
// قابلة للتعديل والحذف — لا تُفرض على التاجر.
export default function DemoContentPanel({ onChanged }) {
  const queryClient = useQueryClient();
  const fetchState = useServerFn(getDemoState);
  const seed = useServerFn(seedDemoContent);
  const remove = useServerFn(deleteDemoContent);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ["demo-content"], queryFn: () => fetchState() });
  const count = data?.products || 0;

  const refresh = async () => {
    await queryClient.invalidateQueries();
    onChanged?.();
  };

  const run = async (action) => {
    setBusy(true);
    try {
      const result = await action();
      await refresh();
      if (result?.skipped) toast.success("المحتوى التجريبي موجود بالفعل");
      else if (result?.products !== undefined && result?.landings !== undefined)
        toast.success(`تم حذف ${result.products} منتج تجريبي و${result.landings} صفحة هبوط`);
      else toast.success("تمت إضافة المحتوى التجريبي — عدّله أو احذفه وقتما تريد");
    } catch (error) {
      toast.error(error?.message || "تعذر تنفيذ العملية");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5" /> المحتوى التجريبي
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {count
              ? `${count} منتجات تجريبية مع صفحة هبوط وصفحة شكر جاهزة — كلها قابلة للتعديل أو الحذف.`
              : "أضف منتجات وصفحة هبوط وصفحة شكر جاهزة لتجربة القالب قبل إدخال منتجاتك."}
          </p>
        </div>
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={count ? "outline" : "default"}
          className="h-8 gap-1.5 text-[11.5px]"
          disabled={busy || isLoading}
          onClick={() => run(() => seed())}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Package className="h-3.5 w-3.5" />}
          {count ? "إعادة المحاولة" : "أضف محتوى تجريبي"}
        </Button>

        {count ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" size="sm" variant="ghost" className="h-8 gap-1.5 text-[11.5px] text-destructive" disabled={busy}>
                <Trash2 className="h-3.5 w-3.5" /> احذف المحتوى التجريبي
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>حذف المحتوى التجريبي؟</AlertDialogTitle>
                <AlertDialogDescription>
                  ستُحذف المنتجات التجريبية وصفحات الهبوط المرتبطة بها. منتجاتك الحقيقية لا تُمس.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                <AlertDialogAction onClick={() => run(() => remove())}>احذف</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
    </div>
  );
}